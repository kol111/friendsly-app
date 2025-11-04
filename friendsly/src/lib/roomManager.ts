/**
 * RoomManager - Service for managing Daily.co rooms for 1:1 sessions
 * Handles room creation, token generation, and cleanup
 * Updated: Fixed API parameters - Version 2.0
 */

export interface RoomCreationResult {
  success: boolean;
  roomName?: string;
  roomUrl?: string;
  config?: any;
  error?: string;
}

export interface TokenResult {
  success: boolean;
  token?: string;
  error?: string;
}

export class RoomManager {
  private static readonly DAILY_API_KEY = "f65dcab9985410079fa0eac8f62e23234422ea56e726c88a891cef11032ac9c4";
  private static readonly DAILY_API_BASE = "https://api.daily.co/v1";

  /**
   * Create a public room for live queue sessions
   */
  static async createLiveRoom(creatorId: string): Promise<RoomCreationResult> {
    // Create a simpler, shorter room name
    const timestamp = Date.now().toString().slice(-8);
    const shortId = creatorId.slice(0, 8);
    const roomName = `friendsly_${shortId}_${timestamp}`;
    
    console.log("🏗️ Creating live Daily.co room:", roomName);
    
    try {
      const response = await fetch(`${this.DAILY_API_BASE}/rooms`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${this.DAILY_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: roomName,
          privacy: "public",
          properties: {
            max_participants: 2,
            enable_recording: false,
            enable_screenshare: false
          }
        }),
      });

      console.log("📡 Daily.co API response status:", response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error("❌ Daily.co API error:", response.status, errorText);
        throw new Error(`Daily API error: ${response.status} ${errorText}`);
      }
      
      const data = await response.json();
      console.log("✅ Live room created successfully:", data.url);
      
      return { 
        success: true, 
        roomName: data.name, 
        roomUrl: data.url 
      };
    } catch (error: any) {
      console.error("💥 Error creating live room:", error);
      // Return fallback room
      return { 
        success: false, 
        roomUrl: "https://beancan.daily.co/iQjfQ32MxYYT2rOsmZ0v",
        roomName: "fallback_room",
        error: error.message 
      };
    }
  }

  /**
   * Create a dedicated 1:1 room for a scheduled session
   */
  static async createOneOnOneRoom(
    creatorId: string, 
    fanId: string, 
    sessionId: string
  ): Promise<RoomCreationResult> {
    // Create a unique room name for this session
    const timestamp = Date.now().toString().slice(-8);
    const sessionPrefix = sessionId.toString().slice(-4);
    const roomName = `session_${sessionPrefix}_${timestamp}`;
    
    console.log("🏗️ Creating 1:1 Daily.co room:", roomName);
    
    const requestBody = {
      name: roomName,
      privacy: "private",
      properties: {
        max_participants: 2,
        exp: Math.floor(Date.now() / 1000) + (60 * 60 * 4),
        eject_at_room_exp: true
      }
    };
    
    console.log("📤 Room creation request body:", JSON.stringify(requestBody, null, 2));
    
    try {
      const response = await fetch(`${this.DAILY_API_BASE}/rooms`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${this.DAILY_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      console.log("📡 Daily.co API response status:", response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error("❌ Daily.co API error:", response.status, errorText);
        throw new Error(`Daily API error: ${response.status} ${errorText}`);
      }
      
      const data = await response.json();
      console.log("✅ 1:1 room created successfully:", data.url);
      
      return { 
        success: true, 
        roomName: data.name, 
        roomUrl: data.url,
        config: data.config 
      };
    } catch (error: any) {
      console.error("💥 Error creating 1:1 room:", error);
      return { 
        success: false, 
        error: error.message || "Failed to create room"
      };
    }
  }

  /**
   * Create meeting tokens for private room access
   */
  static async createMeetingToken(
    roomName: string, 
    userId: string, 
    role: 'creator' | 'fan',
    userName?: string
  ): Promise<TokenResult> {
    console.log(`🎫 Creating meeting token for ${role}:`, userId);
    
    const tokenRequestBody = {
      properties: {
        room_name: roomName,
        user_name: userName || (role === 'creator' ? 'Creator' : 'Fan'),
        is_owner: role === 'creator',
        exp: Math.floor(Date.now() / 1000) + (60 * 60 * 4)
      }
    };
    
    console.log("📤 Token creation request body:", JSON.stringify(tokenRequestBody, null, 2));
    
    try {
      const response = await fetch(`${this.DAILY_API_BASE}/meeting-tokens`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${this.DAILY_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(tokenRequestBody),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("❌ Token creation error:", response.status, errorText);
        throw new Error(`Token error: ${response.status} ${errorText}`);
      }
      
      const data = await response.json();
      console.log(`✅ Meeting token created for ${role}`);
      
      return { success: true, token: data.token };
    } catch (error: any) {
      console.error("💥 Error creating meeting token:", error);
      return { 
        success: false, 
        error: error.message || "Failed to create token"
      };
    }
  }

  /**
   * Get room information
   */
  static async getRoomInfo(roomName: string) {
    try {
      const response = await fetch(`${this.DAILY_API_BASE}/rooms/${roomName}`, {
        headers: {
          "Authorization": `Bearer ${this.DAILY_API_KEY}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to get room info: ${response.statusText}`);
      }

      const data = await response.json();
      return { success: true, room: data };
    } catch (error: any) {
      console.error("Error getting room info:", error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Update room configuration
   */
  static async updateRoomConfig(roomName: string, config: any) {
    try {
      const response = await fetch(`${this.DAILY_API_BASE}/rooms/${roomName}`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${this.DAILY_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(config),
      });

      if (!response.ok) {
        throw new Error(`Failed to update room: ${response.statusText}`);
      }

      const data = await response.json();
      return { success: true, room: data };
    } catch (error: any) {
      console.error("Error updating room:", error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Delete room after session ends
   */
  static async deleteRoom(roomName: string) {
    console.log("🗑️ Deleting room:", roomName);
    
    try {
      const response = await fetch(`${this.DAILY_API_BASE}/rooms/${roomName}`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${this.DAILY_API_KEY}`,
        },
      });

      if (!response.ok && response.status !== 404) {
        // 404 is OK - room already deleted
        throw new Error(`Failed to delete room: ${response.statusText}`);
      }

      console.log("✅ Room deleted successfully");
      return { success: true };
    } catch (error: any) {
      console.error("💥 Error deleting room:", error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get active participants in a room
   */
  static async getRoomParticipants(roomName: string) {
    try {
      const response = await fetch(`${this.DAILY_API_BASE}/rooms/${roomName}/presence`, {
        headers: {
          "Authorization": `Bearer ${this.DAILY_API_KEY}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to get participants: ${response.statusText}`);
      }

      const data = await response.json();
      return { success: true, participants: data.participants || [] };
    } catch (error: any) {
      console.error("Error getting room participants:", error);
      return { success: false, error: error.message, participants: [] };
    }
  }

  /**
   * End a room session (kick all participants)
   */
  static async endRoomSession(roomName: string) {
    console.log("🛑 Ending room session:", roomName);
    
    try {
      // First, get current participants
      const participantsResult = await this.getRoomParticipants(roomName);
      
      if (participantsResult.success && participantsResult.participants.length > 0) {
        // Eject all participants
        const response = await fetch(`${this.DAILY_API_BASE}/rooms/${roomName}/eject`, {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${this.DAILY_API_KEY}`,
            "Content-Type": "application/json",
          },
        });

        if (!response.ok) {
          throw new Error(`Failed to end session: ${response.statusText}`);
        }
      }

      console.log("✅ Room session ended successfully");
      return { success: true };
    } catch (error: any) {
      console.error("💥 Error ending room session:", error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Create a room URL with token embedded
   */
  static createRoomUrlWithToken(roomUrl: string, token: string): string {
    const url = new URL(roomUrl);
    url.searchParams.set('t', token);
    return url.toString();
  }

  /**
   * Validate room name format
   */
  static isValidRoomName(roomName: string): boolean {
    // Daily.co room names must be 2-100 characters, alphanumeric + hyphens/underscores
    const roomNameRegex = /^[a-zA-Z0-9_-]{2,100}$/;
    return roomNameRegex.test(roomName);
  }

  /**
   * Generate a unique room name for a session
   */
  static generateRoomName(sessionId: string | number, prefix: string = "session"): string {
    const timestamp = Date.now().toString().slice(-8);
    const sessionPrefix = sessionId.toString().slice(-4);
    return `${prefix}_${sessionPrefix}_${timestamp}`;
  }
}

export default RoomManager;
