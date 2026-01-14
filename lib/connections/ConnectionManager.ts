// Connection Manager with dual bridge support
// Primary: Foxglove Bridge (placeholder for @tier4/roslibjs-foxglove)
// Fallback: Rosbridge via roslib

import * as ROSLIB from "roslib";
import type {
  ConnectionConfig,
  ConnectionState,
  BridgeType,
  SubscriptionOptions,
} from "../types";

// Event emitter for connection events
type ConnectionEventType = "connected" | "disconnected" | "error" | "message";
type ConnectionEventCallback = (data?: unknown) => void;

export class ConnectionManager {
  private connections: Map<string, ROSLIB.Ros> = new Map();
  private subscriptions: Map<string, ROSLIB.Topic<unknown>> = new Map();
  private eventListeners: Map<
    ConnectionEventType,
    Set<ConnectionEventCallback>
  > = new Map();
  private connectionStates: Map<string, ConnectionState> = new Map();
  private reconnectTimers: Map<string, ReturnType<typeof setTimeout>> =
    new Map();
  private messageTimestamps: Map<string, number[]> = new Map();

  constructor() {
    // Initialize event listener maps
    (
      ["connected", "disconnected", "error", "message"] as ConnectionEventType[]
    ).forEach((type) => {
      this.eventListeners.set(type, new Set());
    });
  }

  /**
   * Formats an unknown error into a readable message.
   * Handles ROSLIB error events which are DOM Events, not Error objects.
   */
  private formatError(error: unknown): string {
    if (error instanceof Error) {
      return error.message;
    }
    // DOM Event from WebSocket (e.g., connection refused)
    if (error && typeof error === "object") {
      // Check for common Event properties
      if ("type" in error && (error as { type: string }).type === "error") {
        return "WebSocket connection failed - is rosbridge/foxglove_bridge running?";
      }
      if (
        "message" in error &&
        typeof (error as { message: unknown }).message === "string"
      ) {
        return (error as { message: string }).message;
      }
    }
    if (typeof error === "string") {
      return error;
    }
    return "Unknown connection error";
  }

  async connect(config: ConnectionConfig): Promise<ROSLIB.Ros> {
    const connectionState: ConnectionState = {
      isConnected: false,
      activeBridgeType: null,
      messageRate: 0,
      latency: 0,
      packetLoss: 0,
      lastConnectedAt: null,
      reconnectAttempts: 0,
    };
    this.connectionStates.set(config.name, connectionState);

    let connection: ROSLIB.Ros | null = null;

    // Try Foxglove first (placeholder for now)
    if (config.type === "foxglove") {
      try {
        connection = await this.connectFoxglove(config);
        connectionState.activeBridgeType = "foxglove";
      } catch (error) {
        console.warn(
          "Foxglove connection failed, falling back to rosbridge:",
          error
        );
        // Fall through to rosbridge
      }
    }

    // Try Rosbridge
    // TODO: HANDLE RECONNECT BETTER AFTER DISCONNECT
    if (!connection) {
      try {
        connection = await this.connectRosbridge(config);
        connectionState.activeBridgeType = "rosbridge";
      } catch (error) {
        const errorMessage = this.formatError(error);
        this.emit("error", { config, error: new Error(errorMessage) });
        throw new Error(`Connection failed: ${errorMessage}`);
      }
    }

    if (connection) {
      this.connections.set(config.name, connection);
      connectionState.isConnected = true;
      connectionState.lastConnectedAt = Date.now();
      this.setupHealthMonitoring(config.name);
      this.emit("connected", {
        name: config.name,
        type: connectionState.activeBridgeType,
      });
      return connection;
    }

    throw new Error("All connection attempts failed");
  }

  // Placeholder for Foxglove bridge connection
  // TODO: Implement with @tier4/roslibjs-foxglove when available
  private async connectFoxglove(config: ConnectionConfig): Promise<ROSLIB.Ros> {
    console.log(`[Foxglove] Placeholder - would connect to ${config.url}`);
    throw new Error(
      "Foxglove bridge not implemented - falling back to rosbridge"
    );
  }

  private async connectRosbridge(
    config: ConnectionConfig
  ): Promise<ROSLIB.Ros> {
    return new Promise((resolve, reject) => {
      const ros = new ROSLIB.Ros({ url: config.url });

      const timeoutId = setTimeout(() => {
        ros.close();
        reject(new Error(`Connection timeout to ${config.url}`));
      }, 10000);

      ros.on("connection", () => {
        clearTimeout(timeoutId);
        console.log(`[Rosbridge] Connected to ${config.url}`);
        resolve(ros);
      });

      ros.on("error", (error: unknown) => {
        clearTimeout(timeoutId);
        reject(error);
      });

      ros.on("close", () => {
        console.log(`[Rosbridge] Connection closed: ${config.name}`);
        this.handleDisconnect(config);
      });
    });
  }

  private handleDisconnect(config: ConnectionConfig): void {
    const state = this.connectionStates.get(config.name);
    if (state) {
      state.isConnected = false;
    }
    this.emit("disconnected", { name: config.name });

    // Attempt reconnection
    if (state && state.reconnectAttempts < config.maxReconnectAttempts) {
      const timer = setTimeout(() => {
        state.reconnectAttempts++;
        console.log(
          `[Reconnect] Attempt ${state.reconnectAttempts} for ${config.name}`
        );
        this.connect(config).catch(console.error);
      }, config.reconnectInterval);

      this.reconnectTimers.set(config.name, timer);
    }
  }

  subscribeToTopic(
    connectionName: string,
    topicName: string,
    messageType: string,
    callback: (message: unknown) => void,
    options?: SubscriptionOptions
  ): () => void {
    const connection = this.connections.get(connectionName);
    if (!connection) {
      throw new Error(`Connection ${connectionName} not found`);
    }

    const topic = new ROSLIB.Topic({
      ros: connection,
      name: topicName,
      messageType: messageType,
      throttle_rate: options?.throttleRate || 0,
      queue_size: options?.queueSize || 10,
    });

    // Track message rate
    if (!this.messageTimestamps.has(topicName)) {
      this.messageTimestamps.set(topicName, []);
    }

    const wrappedCallback = (message: unknown) => {
      // Track timestamp for rate calculation
      const timestamps = this.messageTimestamps.get(topicName)!;
      timestamps.push(Date.now());
      // Keep only last 100 timestamps
      if (timestamps.length > 100) {
        timestamps.shift();
      }

      this.emit("message", { topic: topicName, message });
      callback(message);
    };

    topic.subscribe(wrappedCallback);
    this.subscriptions.set(`${connectionName}:${topicName}`, topic);

    // Return unsubscribe function
    return () => {
      topic.unsubscribe();
      this.subscriptions.delete(`${connectionName}:${topicName}`);
    };
  }

  unsubscribeFromTopic(connectionName: string, topicName: string): void {
    const key = `${connectionName}:${topicName}`;
    const topic = this.subscriptions.get(key);
    if (topic) {
      topic.unsubscribe();
      this.subscriptions.delete(key);
    }
  }

  async getTopics(
    connectionName: string
  ): Promise<{ topics: string[]; types: string[] }> {
    const connection = this.connections.get(connectionName);
    if (!connection) {
      throw new Error(`Connection ${connectionName} not found`);
    }

    return new Promise((resolve, reject) => {
      connection.getTopics(
        (result: { topics: string[]; types: string[] }) => resolve(result),
        (error: string) => reject(new Error(error))
      );
    });
  }

  // Get message type details (one-time fetch, no subscription needed)
  async getMessageDetails(
    connectionName: string,
    messageType: string
  ): Promise<{
    typedefs: Array<{
      fieldnames: string[];
      fieldtypes: string[];
      type: string;
    }>;
  }> {
    const connection = this.connections.get(connectionName);
    if (!connection) {
      throw new Error(`Connection ${connectionName} not found`);
    }

    return new Promise((resolve, reject) => {
      // rosapi expects just the type string, not wrapped in an object
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (connection as any).getMessageDetails(
        messageType,
        (details: {
          typedefs: Array<{
            fieldnames: string[];
            fieldtypes: string[];
            type: string;
          }>;
        }) => resolve(details),
        (error: string) => reject(new Error(error))
      );
    });
  }

  // Get list of available services
  async getServices(connectionName: string): Promise<{ services: string[] }> {
    const connection = this.connections.get(connectionName);
    if (!connection) {
      throw new Error(`Connection ${connectionName} not found`);
    }

    return new Promise((resolve, reject) => {
      connection.getServices(
        (services: string[]) => resolve({ services }),
        (error: string) => reject(new Error(error))
      );
    });
  }

  // Get service type for a specific service
  async getServiceType(
    connectionName: string,
    serviceName: string
  ): Promise<string> {
    const connection = this.connections.get(connectionName);
    if (!connection) {
      throw new Error(`Connection ${connectionName} not found`);
    }

    return new Promise((resolve, reject) => {
      connection.getServiceType(
        serviceName,
        (type: string) => resolve(type),
        (error: string) => reject(new Error(error))
      );
    });
  }

  // Get service request/response message details
  async getServiceRequestDetails(
    connectionName: string,
    serviceType: string
  ): Promise<{
    request: { fieldnames: string[]; fieldtypes: string[] };
    response: { fieldnames: string[]; fieldtypes: string[] };
  }> {
    const connection = this.connections.get(connectionName);
    if (!connection) {
      throw new Error(`Connection ${connectionName} not found`);
    }

    // Service types are in format "package/ServiceName"
    // Request type is "package/ServiceName_Request" or just the request fields
    // We use getMessageDetails on the service type which returns both request and response
    return new Promise((resolve, reject) => {
      // rosbridge provides getServiceRequestDetails via rosapi - expects string type
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (connection as any).getServiceRequestDetails(
        serviceType,
        (details: {
          typedefs: Array<{
            fieldnames: string[];
            fieldtypes: string[];
            type: string;
          }>;
        }) => {
          // Parse the typedefs to extract request and response schemas
          const requestFields: { fieldnames: string[]; fieldtypes: string[] } =
            {
              fieldnames: [],
              fieldtypes: [],
            };
          const responseFields: { fieldnames: string[]; fieldtypes: string[] } =
            {
              fieldnames: [],
              fieldtypes: [],
            };

          for (const typedef of details.typedefs) {
            if (
              typedef.type.endsWith("Request") ||
              typedef.type.endsWith("_Request")
            ) {
              requestFields.fieldnames = typedef.fieldnames;
              requestFields.fieldtypes = typedef.fieldtypes;
            } else if (
              typedef.type.endsWith("Response") ||
              typedef.type.endsWith("_Response")
            ) {
              responseFields.fieldnames = typedef.fieldnames;
              responseFields.fieldtypes = typedef.fieldtypes;
            }
          }

          // If no explicit Request/Response types found, use the first typedef as request
          if (
            requestFields.fieldnames.length === 0 &&
            details.typedefs.length > 0
          ) {
            requestFields.fieldnames = details.typedefs[0].fieldnames || [];
            requestFields.fieldtypes = details.typedefs[0].fieldtypes || [];
          }

          resolve({ request: requestFields, response: responseFields });
        },
        (error: string) => reject(new Error(error))
      );
    });
  }

  // Call a ROS service
  async callService(
    connectionName: string,
    serviceName: string,
    serviceType: string,
    request: Record<string, unknown>
  ): Promise<unknown> {
    const connection = this.connections.get(connectionName);
    if (!connection) {
      throw new Error(`Connection ${connectionName} not found`);
    }

    const service = new ROSLIB.Service({
      ros: connection,
      name: serviceName,
      serviceType: serviceType,
    });

    return new Promise((resolve, reject) => {
      // roslib accepts plain objects for service requests
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      service.callService(
        request as any,
        (response: unknown) => resolve(response),
        (error: string) => reject(new Error(error))
      );
    });
  }

  // Get list of all parameter names
  async getParams(connectionName: string): Promise<string[]> {
    const connection = this.connections.get(connectionName);
    if (!connection) {
      throw new Error(`Connection ${connectionName} not found`);
    }

    return new Promise((resolve, reject) => {
      connection.getParams(
        (params: string[]) => resolve(params),
        (error: string) => reject(new Error(error))
      );
    });
  }

  // Get a specific parameter value
  async getParam(connectionName: string, paramName: string): Promise<unknown> {
    const connection = this.connections.get(connectionName);
    if (!connection) {
      throw new Error(`Connection ${connectionName} not found`);
    }

    const param = new ROSLIB.Param({
      ros: connection,
      name: paramName,
    });

    return new Promise((resolve, reject) => {
      param.get(
        (value: unknown) => resolve(value),
        (error: string) => reject(new Error(error))
      );
    });
  }

  // Set a parameter value
  async setParam(
    connectionName: string,
    paramName: string,
    value: unknown
  ): Promise<void> {
    const connection = this.connections.get(connectionName);
    if (!connection) {
      throw new Error(`Connection ${connectionName} not found`);
    }

    const param = new ROSLIB.Param({
      ros: connection,
      name: paramName,
    });

    return new Promise((resolve, reject) => {
      param.set(
        value,
        () => resolve(),
        (error: string) => reject(new Error(error))
      );
    });
  }

  // Delete a parameter
  async deleteParam(connectionName: string, paramName: string): Promise<void> {
    const connection = this.connections.get(connectionName);
    if (!connection) {
      throw new Error(`Connection ${connectionName} not found`);
    }

    const param = new ROSLIB.Param({
      ros: connection,
      name: paramName,
    });

    return new Promise((resolve, reject) => {
      param.delete(
        () => resolve(),
        (error: string) => reject(new Error(error))
      );
    });
  }

  // Get list of ROS nodes
  async getNodes(connectionName: string): Promise<string[]> {
    const connection = this.connections.get(connectionName);
    if (!connection) {
      throw new Error(`Connection ${connectionName} not found`);
    }

    return new Promise((resolve, reject) => {
      connection.getNodes(
        (nodes: string[]) => resolve(nodes),
        (error: string) => reject(new Error(error))
      );
    });
  }

  // Get system state (publishers and subscribers for all topics)
  // This uses rosapi's /rosapi/nodes service internally via roslib
  async getSystemState(connectionName: string): Promise<{
    publishers: Array<{ topic: string; nodes: string[] }>;
    subscribers: Array<{ topic: string; nodes: string[] }>;
  }> {
    const connection = this.connections.get(connectionName);
    if (!connection) {
      throw new Error(`Connection ${connectionName} not found`);
    }

    // Get topics and nodes, then build the system state
    const [{ topics, types }, nodes] = await Promise.all([
      this.getTopics(connectionName),
      this.getNodes(connectionName),
    ]);

    // For each topic, get publishers and subscribers
    // roslib doesn't have a direct getTopicInfo, so we'll use rosapi services
    const publishers: Array<{ topic: string; nodes: string[] }> = [];
    const subscribers: Array<{ topic: string; nodes: string[] }> = [];

    // We need to get topic info for each topic - this uses rosapi/topic_info
    const topicInfoPromises = topics.map((topic) =>
      this.getTopicInfo(connectionName, topic).catch(() => null)
    );

    const topicInfos = await Promise.all(topicInfoPromises);

    topicInfos.forEach((info, idx) => {
      if (info) {
        publishers.push({ topic: topics[idx], nodes: info.publishers });
        subscribers.push({ topic: topics[idx], nodes: info.subscribers });
      }
    });

    return { publishers, subscribers };
  }

  // Get publisher and subscriber nodes for a specific topic
  async getTopicInfo(
    connectionName: string,
    topicName: string
  ): Promise<{ publishers: string[]; subscribers: string[] }> {
    const connection = this.connections.get(connectionName);
    if (!connection) {
      throw new Error(`Connection ${connectionName} not found`);
    }

    // Use rosapi/publishers and rosapi/subscribers services
    const pubService = new ROSLIB.Service({
      ros: connection,
      name: "/rosapi/publishers",
      serviceType: "rosapi/Publishers",
    });

    const subService = new ROSLIB.Service({
      ros: connection,
      name: "/rosapi/subscribers",
      serviceType: "rosapi/Subscribers",
    });

    const pubPromise = new Promise<string[]>((resolve) => {
      pubService.callService(
        { topic: topicName } as any,
        (response: unknown) => {
          const res = response as { publishers: string[] };
          resolve(res.publishers || []);
        },
        () => resolve([])
      );
    });

    const subPromise = new Promise<string[]>((resolve) => {
      subService.callService(
        { topic: topicName } as any,
        (response: unknown) => {
          const res = response as { subscribers: string[] };
          resolve(res.subscribers || []);
        },
        () => resolve([])
      );
    });

    const [publishers, subscribers] = await Promise.all([
      pubPromise,
      subPromise,
    ]);
    return { publishers, subscribers };
  }

  getConnectionState(name: string): ConnectionState | undefined {
    return this.connectionStates.get(name);
  }

  getMessageRate(topicName: string): number {
    const timestamps = this.messageTimestamps.get(topicName);
    if (!timestamps || timestamps.length < 2) return 0;

    const now = Date.now();
    const recentTimestamps = timestamps.filter((t) => now - t < 1000);
    return recentTimestamps.length;
  }

  publishToTopic(
    connectionName: string,
    topicName: string,
    messageType: string,
    message: Record<string, unknown>
  ): void {
    const connection = this.connections.get(connectionName);
    if (!connection) {
      throw new Error(`Connection ${connectionName} not found`);
    }

    const topic = new ROSLIB.Topic({
      ros: connection,
      name: topicName,
      messageType: messageType,
    });

    // Publish message directly - roslib accepts plain objects
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    topic.publish(message as any);
  }

  disconnect(name: string): void {
    const connection = this.connections.get(name);
    if (connection) {
      connection.close();
      this.connections.delete(name);
    }

    const timer = this.reconnectTimers.get(name);
    if (timer) {
      clearTimeout(timer);
      this.reconnectTimers.delete(name);
    }

    this.connectionStates.delete(name);
  }

  private setupHealthMonitoring(name: string): void {
    // Update latency periodically
    setInterval(() => {
      const state = this.connectionStates.get(name);
      if (state && state.isConnected) {
        // Simple latency estimation based on message timestamps
        // In production, this would use actual ping/pong
        state.latency = Math.random() * 10 + 5; // Placeholder
      }
    }, 1000);
  }

  // Event emitter methods
  on(
    event: ConnectionEventType,
    callback: ConnectionEventCallback
  ): () => void {
    this.eventListeners.get(event)?.add(callback);
    return () => this.eventListeners.get(event)?.delete(callback);
  }

  private emit(event: ConnectionEventType, data?: unknown): void {
    this.eventListeners.get(event)?.forEach((callback) => callback(data));
  }
}

// Singleton instance
export const connectionManager = new ConnectionManager();
