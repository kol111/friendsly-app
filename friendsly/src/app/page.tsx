"use client";
import React, { useState, useEffect } from "react";
import { sb } from "./supabase";

// Daily.co API configuration
const DAILY_API_KEY = "f65dcab9985410079fa0eac8f62e23234422ea56e726c88a891cef11032ac9c4";

// Simple Daily room creation
const createDailyRoom = async (creatorId: string) => {
  // Create a simpler, shorter room name
  const timestamp = Date.now().toString().slice(-8); // Last 8 digits
  const shortId = creatorId.slice(0, 8); // First 8 chars of creator ID
  const roomName = `friendsly_${shortId}_${timestamp}`;
  
  console.log("🏗️ Creating Daily.co room with name:", roomName);
  
  try {
    const response = await fetch("https://api.daily.co/v1/rooms", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${DAILY_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: roomName,
        privacy: "public", // Change to public to avoid token issues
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
    console.log("✅ Daily.co room created successfully:", data.url);
    return { success: true, url: data.url, roomName: data.name };
  } catch (error) {
    console.error("💥 Error creating Daily room:", error);
    // Use your working fallback room
    return { 
      success: false, 
      url: "https://beancan.daily.co/iQjfQ32MxYYT2rOsmZ0v", 
      roomName: "fallback_room" 
    };
  }
};

// Create Daily.co meeting tokens for private room access
const createDailyToken = async (roomName: string, isHost: boolean = false) => {
  try {
    const response = await fetch("https://api.daily.co/v1/meeting-tokens", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${DAILY_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        properties: {
          room_name: roomName,
          is_owner: isHost,
          exp: Math.floor(Date.now() / 1000) + (60 * 60 * 2) // 2 hours
        },
      }),
    });

    if (!response.ok) throw new Error(`Daily token error: ${response.statusText}`);
    
    const data = await response.json();
    return { success: true, token: data.token };
  } catch (error) {
    console.error("Error creating Daily token:", error);
    return { success: false, token: null };
  }
};

export default function Page() {
  // Auth states
  const [user, setUser] = useState<any>(null);
  const [userRole, setUserRole] = useState<string>("");
  const [loading, setLoading] = useState(true);
  
  // Existing states
  const [role, setRole] = useState("");
  const [name, setName] = useState("");
  const [userId, setUserId] = useState<string>("");
  const [isActive, setIsActive] = useState(false);
  const [queueCount, setQueueCount] = useState(0);
  const [queuePosition, setQueuePosition] = useState(0);

  // Multi-creator states - separated for better isolation
  const [currentRoomUrl, setCurrentRoomUrl] = useState(""); // For iframe display
  const [currentRoomName, setCurrentRoomName] = useState(""); // For current session
  const [myCreatorRoom, setMyCreatorRoom] = useState<{url: string, name: string} | null>(null); // For creator's own room
  const [dailyToken, setDailyToken] = useState("");
  const [viewMode, setViewMode] = useState<"main" | "explore" | "calendar">("main");
  const [liveCreators, setLiveCreators] = useState<any[]>([]);
  const [isTransitioning, setIsTransitioning] = useState(false);

  // Calendar booking states
  const [timeSlots, setTimeSlots] = useState<any[]>([]);
  const [bookingRequests, setBookingRequests] = useState<any[]>([]);
  const [newSlot, setNewSlot] = useState({ date: "", startTime: "", endTime: "" });

  // Profile system states
  const [selectedCreator, setSelectedCreator] = useState<any>(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [creatorProfiles, setCreatorProfiles] = useState<any[]>([]);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<any>(null);
  const [profileForm, setProfileForm] = useState({ displayName: "", description: "" });

  // Auth form states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [selectedRole, setSelectedRole] = useState<"creator" | "fan">("fan");
  const [isLogin, setIsLogin] = useState(true);

  // Initialize auth
  useEffect(() => {
    const getSession = async () => {
      const { data: { session } } = await sb.auth.getSession();
      if (session?.user) {
        setUser(session.user);
        const role = session.user.user_metadata?.role || "fan";
        setUserRole(role);
        setName(session.user.user_metadata?.name || session.user.email?.split('@')[0] || "User");
        setUserId(session.user.id);
      }
      setLoading(false);
    };

    getSession();

    const { data: { subscription } } = sb.auth.onAuthStateChange((event, session) => {
      if (session?.user) {
        setUser(session.user);
        const role = session.user.user_metadata?.role || "fan";
        setUserRole(role);
        setName(session.user.user_metadata?.name || session.user.email?.split('@')[0] || "User");
        setUserId(session.user.id);
      } else {
        setUser(null);
        setUserRole("");
        setRole("");
        setName("");
        setUserId("");
        // Reset room state on sign out
        setCurrentRoomUrl("");
        setCurrentRoomName("");
        setMyCreatorRoom(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Fetch calendar data and profile for creators
  useEffect(() => {
    if (userRole === "creator" && userId) {
      fetchTimeSlots();
      fetchBookingRequests();
      fetchCreatorProfiles();
      
      // Initialize profile form with current user data
      setProfileForm({
        displayName: name || "",
        description: ""
      });
    }
  }, [userRole, userId, name]);

  // Real-time subscription for fans to watch their queue status
  useEffect(() => {
    if (!userId || userRole !== "fan") return;

    console.log(`Setting up real-time subscription for user ${userId} with userRole ${userRole} and role ${role}`);

    // Subscribe to changes in the queue for this user
    const subscription = sb
      .channel('queue-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'queue',
          filter: `user_id=eq.${userId}`
        },
        async (payload) => {
          console.log('Queue change received:', payload);
          if (payload.eventType === 'UPDATE') {
            const newStatus = payload.new.status;
            console.log(`Status changed to: ${newStatus}`);
            if (newStatus === 'active') {
              console.log('User promoted to active - setting room URL now');
              
              // Find the creator's room info when promoted to active
              const { data: creatorDataArray } = await sb
                .from("queue")
                .select("room_name, room_url")
                .eq("creator_id", payload.new.creator_id)
                .eq("status", "host")
                .order("enq_at", { ascending: false });

              const creatorData = creatorDataArray && creatorDataArray.length > 0 ? creatorDataArray[0] : null;
              
              if (creatorData && creatorData.room_url) {
                console.log('🎯 Setting room URL for active fan:', creatorData.room_url);
                setCurrentRoomUrl(creatorData.room_url);
                setCurrentRoomName(creatorData.room_name);
              }
              
              setIsActive(true);
              setRole("fan"); // Ensure role is set when promoted
            } else if (newStatus === 'done') {
              // Fan was kicked out or finished - immediately remove from call
              console.log('Fan kicked out - clearing all call state');
              setIsActive(false);
              setRole("");
              setCurrentRoomUrl(""); // Clear room URL to exit call
              setCurrentRoomName("");
              setDailyToken(""); // Clear token
            }
          } else if (payload.eventType === 'DELETE') {
            // Fan was removed from queue - clear all state
            console.log('User deleted from queue - clearing all state');
            setIsActive(false);
            setRole("");
            setCurrentRoomUrl(""); // Clear room URL
            setCurrentRoomName("");
            setDailyToken(""); // Clear token
          }
        }
      )
      .subscribe();

    // Also do initial polling as backup
    const checkStatus = async () => {
      const { data, error } = await sb.from("queue").select("status").eq("user_id", userId);
      console.log('Polling check - queue data:', data);
      console.log('Polling check - error:', error);
      
      // Get the most recent entry for this user
      const latestEntry = data && data.length > 0 ? data[data.length - 1] : null;
      
      if (latestEntry?.status === "active") {
        console.log('Polling: Setting user to active');
        setIsActive(true);
        setRole("fan"); // Ensure role is set
      } else if (latestEntry?.status === "done" || !latestEntry) {
        setIsActive(false);
        if (role === "fan") {
          setRole("");
        }
      }
    };

    checkStatus();
    const interval = setInterval(checkStatus, 3000);

    return () => {
      subscription.unsubscribe();
      clearInterval(interval);
    };
  }, [userId, userRole]); // Changed from role to userRole

  // Release on unload for fans
  useEffect(() => {
    const handleBeforeUnload = async () => {
      if (userId && role === "fan" && isActive) {
        await sb
          .from("queue")
          .update({ status: "done" })
          .eq("user_id", userId);
        
        // Promote next person after releasing
        const { data: nextInQueue } = await sb
          .from("queue")
          .select("*")
          .eq("status", "queued")
          .order("enq_at", { ascending: true })
          .limit(1);
        
        if (nextInQueue && nextInQueue.length > 0) {
          await sb
            .from("queue")
            .update({ status: "active" })
            .eq("user_id", nextInQueue[0].user_id);
        }
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      if (userId && role === "fan" && isActive) {
        sb
          .from("queue")
          .update({ status: "done" })
          .eq("user_id", userId)
          .then(async () => {
            const { data: nextInQueue } = await sb
              .from("queue")
              .select("*")
              .eq("status", "queued")
              .order("enq_at", { ascending: true })
              .limit(1);
            
            if (nextInQueue && nextInQueue.length > 0) {
              await sb
                .from("queue")
                .update({ status: "active" })
                .eq("user_id", nextInQueue[0].user_id);
            }
          });
      }
    };
  }, [userId, role, isActive]);

  // Fetch queue count for hosts
  useEffect(() => {
    if (role !== "host") return;

    const fetchQueueCount = async () => {
      const creatorRoomName = myCreatorRoom?.name || currentRoomName;
      if (!creatorRoomName) {
        setQueueCount(0);
        return;
      }
      
      const { count } = await sb
        .from("queue")
        .select("*", { count: 'exact', head: true })
        .eq("status", "queued")
        .eq("creator_id", userId)
        .eq("room", creatorRoomName); // Filter by creator's specific room
      
      setQueueCount(count || 0);
    };

    // Subscribe to queue changes to update count in real-time
    const subscription = sb
      .channel('queue-count-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'queue'
        },
        () => {
          fetchQueueCount();
        }
      )
      .subscribe();

    fetchQueueCount();
    const interval = setInterval(fetchQueueCount, 5000);

    return () => {
      subscription.unsubscribe();
      clearInterval(interval);
    };
  }, [role]);

  // Fetch queue position for fans
  useEffect(() => {
    if (role !== "fan" || !userId) return;

    const fetchQueuePosition = async () => {
      // First get the current user's enq_at timestamp, creator_id, and room
      const { data: queuedUsers } = await sb
        .from("queue")
        .select("enq_at, creator_id, room")
        .eq("user_id", userId)
        .eq("status", "queued");

      const currentUser = queuedUsers && queuedUsers.length > 0 ? queuedUsers[0] : null;

      if (currentUser) {
        // Count how many people joined before this user in the SAME creator's room
        const { count } = await sb
          .from("queue")
          .select("*", { count: 'exact', head: true })
          .eq("status", "queued")
          .eq("creator_id", currentUser.creator_id)
          .eq("room", currentUser.room) // Filter by specific room
          .lt("enq_at", currentUser.enq_at);

        setQueuePosition(count || 0);
      }
    };

    // Subscribe to queue changes to update position in real-time
    const subscription = sb
      .channel('queue-position-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'queue'
        },
        () => {
          fetchQueuePosition();
        }
      )
      .subscribe();

    fetchQueuePosition();
    const interval = setInterval(fetchQueuePosition, 3000);

    return () => {
      subscription.unsubscribe();
      clearInterval(interval);
    };
  }, [role, userId]);

  // Auth functions
  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        const { error } = await sb.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
      } else {
        const { error } = await sb.auth.signUp({
          email,
          password,
          options: {
            data: {
              name: displayName,
              role: selectedRole
            }
          }
        });
        if (error) throw error;
        alert("Check your email for verification!");
      }
    } catch (error: any) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  const goLive = async () => {
    if (userRole !== "creator") {
      alert("Only creators can go live!");
      return;
    }
    
    console.log("Going live with Daily.co integration");
    
    try {
      // First, clean up any existing "host" entries for this creator
      const { data: existingLive } = await sb
        .from("queue")
        .select("*")
        .eq("user_id", userId)
        .eq("status", "host");
      
      if (existingLive && existingLive.length > 0) {
        console.log("🧹 Found old live session, cleaning up before creating new one");
        // Remove old host entries
        await sb
          .from("queue")
          .delete()
          .eq("user_id", userId)
          .eq("status", "host");
        console.log("✅ Cleaned up old live session");
      }
      
      // Create unique Daily.co room for this creator
      const roomResult = await createDailyRoom(userId);
      
      if (roomResult.success && roomResult.roomName) {
        // Set creator's own room state
        setMyCreatorRoom({ url: roomResult.url, name: roomResult.roomName });
        // Set current session room (for iframe)
        setCurrentRoomUrl(roomResult.url);
        setCurrentRoomName(roomResult.roomName);
        console.log("✅ Created Daily.co room:", roomResult.url);
        console.log("🎯 Creator room URL set to:", roomResult.url);
        console.log("🎯 Creator room name set to:", roomResult.roomName);
        
        // Since we're using public rooms, no token needed
        setDailyToken(""); // Clear any existing token
        console.log("🔓 Using public room - no token required");
      } else {
        // Use fallback room
        console.log("⚠️ Using fallback room due to creation failure");
        console.log("🎯 Creator fallback room URL set to:", roomResult.url);
        console.log("🎯 Creator fallback room name set to:", roomResult.roomName || "fallback");
        // Set creator's own room state
        setMyCreatorRoom({ url: roomResult.url, name: roomResult.roomName || "fallback" });
        // Set current session room (for iframe)
        setCurrentRoomUrl(roomResult.url);
        setCurrentRoomName(roomResult.roomName || "fallback");
        setDailyToken(""); // No token for fallback room either
      }
      
      // Mark creator as live in the queue system
      console.log("💾 Inserting creator as live in database...");
      const { data: insertResult, error: insertError } = await sb.from("queue").insert({
        user_id: userId,
        name: name + " (LIVE)",
        status: "host",
        creator_id: userId,
        room_name: roomResult.roomName,
        room_url: roomResult.url,
        room: roomResult.roomName // Add room identifier for multi-creator support
      }).select();
      
      if (insertError) {
        console.error("❌ Failed to mark creator as live:", insertError);
        throw new Error("Failed to mark creator as live");
      } else {
        console.log("✅ Creator marked as live in database:", insertResult);
      }
      
      setRole("host");
      setIsActive(true);
      
      console.log("Creator is now live with room:", currentRoomUrl);
    } catch (error) {
      console.error("Error going live:", error);
      alert("Failed to go live. Please try again.");
    }
  };

  const joinQueue = async (targetCreatorId?: string) => {
    if (userRole !== "fan") {
      alert("Only fans can join the queue!");
      return;
    }
    
    // If no creator ID provided, this is legacy support (join current room's creator)
    const creatorToJoin = targetCreatorId || userId;
    
    setRole("fan");
    const roomToJoin = myCreatorRoom?.name || currentRoomName || "";
    const { error } = await sb.from("queue").insert({ 
      user_id: userId, 
      name,
      status: "queued",
      creator_id: creatorToJoin, // Now correctly uses the target creator ID
      room: roomToJoin // Add room identifier
    });
    if (error) {
      console.error("Failed to join queue:", error);
      alert("Failed to join queue. Please try again.");
    } else {
      alert("Joined queue successfully!");
    }
  };

  // Fetch all creators with their availability
  const fetchAllCreators = async () => {
    // Get all unique creators from queue table
    const { data: queueCreators } = await sb
      .from("queue")
      .select("creator_id, name")
      .not("creator_id", "is", null);

    // Try to get time slots (might fail if tables don't exist)
    let slotCreators: any[] = [];
    try {
      const result = await sb
        .from("creator_time_slots")
        .select("creator_id")
        .eq("is_available", true)
        .gte("slot_date", new Date().toISOString().split('T')[0]);
      slotCreators = result.data || [];
    } catch (err) {
      slotCreators = [];
    }

    // Combine and deduplicate creator IDs
    const allCreatorIds = new Set([
      ...(queueCreators?.map((c: any) => c.creator_id) || []),
      ...(slotCreators?.map((c: any) => c.creator_id) || [])
    ]);

    // Get live status
    const { data: liveStatus } = await sb
      .from("queue")
      .select("creator_id, name, id, enq_at")
      .eq("status", "host")
      .order("enq_at", { ascending: false });

    // Get time slots (gracefully handle if table doesn't exist)
    let timeSlots: any[] = [];
    try {
      const result = await sb
        .from("creator_time_slots")
        .select("*")
        .eq("is_available", true)
        .gte("slot_date", new Date().toISOString().split('T')[0]);
      timeSlots = result.data || [];
    } catch (err) {
      timeSlots = [];
    }

    // Get creator profiles
    const { data: profiles } = await sb
      .from("creator_profiles")
      .select("*");

    // Build creator profiles
    const creatorsWithStatus = Array.from(allCreatorIds).map(creatorId => {
      const isLive = liveStatus?.find(live => live.creator_id === creatorId);
      const availableSlots = timeSlots?.filter((slot: any) => slot.creator_id === creatorId) || [];
      const profile = profiles?.find((p: any) => p.creator_id === creatorId);
      const creatorName = profile?.display_name || queueCreators?.find((c: any) => c.creator_id === creatorId)?.name?.replace(" (LIVE)", "") || `Creator`;
      
      return {
        id: creatorId,
        creator_id: creatorId,
        name: creatorName,
        isLive: !!isLive,
        liveData: isLive,
        availableSlots: availableSlots.slice(0, 3),
        profile: profile || {
          display_name: creatorName,
          description: "Hey there! I'm excited to connect with you.",
          avatar_url: null
        }
      };
    });

    setLiveCreators(creatorsWithStatus);
  };

  // Fetch live creators (legacy - keeping for compatibility)
  const fetchLiveCreators = async () => {
    console.log("🔍 Fetching live creators from database...");
    
    const { data, error } = await sb
      .from("queue")
      .select("user_id, name, creator_id, id, enq_at")
      .eq("status", "host")
      .order("enq_at", { ascending: false });
    
    console.log("📊 Raw live creators data:", data);
    console.log("❌ Fetch error (if any):", error);
    
    if (data && data.length > 0) {
      console.log(`✅ Found ${data.length} live creators`);
      // Clean up duplicates: for each creator_id, keep only the most recent entry
      const creatorGroups = data.reduce((groups: any, creator) => {
        const key = creator.creator_id;
        if (!groups[key]) {
          groups[key] = [];
        }
        groups[key].push(creator);
        return groups;
      }, {});
      
      // Remove old duplicate entries from database
      for (const creatorId in creatorGroups) {
        const entries = creatorGroups[creatorId];
        if (entries.length > 1) {
          // Keep the most recent, remove the rest
          const [latest, ...oldEntries] = entries;
          for (const oldEntry of oldEntries) {
            await sb.from("queue").delete().eq("id", oldEntry.id);
            console.log(`Cleaned up duplicate entry for creator ${creatorId}`);
          }
        }
      }
      
      // Get unique creators for display
      const uniqueCreators = Object.values(creatorGroups).map((entries: any) => entries[0]);
      setLiveCreators(uniqueCreators);
    } else {
      console.log("⚠️ No live creators found");
      setLiveCreators([]);
    }
  };

  // Join a specific creator's queue
  const joinCreatorQueue = async (creatorId: string, creatorName: string) => {
    try {
      console.log(`🎯 Attempting to join ${creatorName}'s queue (${creatorId})`);
      
      // First check if user is already in any queue
      const { data: existingQueue } = await sb
        .from("queue")
        .select("*")
        .eq("user_id", userId)
        .in("status", ["queued", "active"]);
      
      if (existingQueue && existingQueue.length > 0) {
        console.log("⚠️ User already in a queue, removing from previous queue");
        // Remove from all previous queues
        await sb
          .from("queue")
          .update({ status: "done", left_at: new Date().toISOString() })
          .eq("user_id", userId)
          .in("status", ["queued", "active"]);
      }
      
      // Get the creator's room info (handle multiple host entries)
      const { data: creatorRooms, error: roomError } = await sb
        .from("queue")
        .select("room_name, room_url, room")
        .eq("creator_id", creatorId)
        .eq("status", "host")
        .order("enq_at", { ascending: false })
        .limit(1);
      
      if (roomError) {
        console.error("❌ Error fetching creator room:", roomError);
        alert("Could not find creator's room. Please try again.");
        return;
      }
      
      const creatorRoom = creatorRooms?.[0];
      if (!creatorRoom) {
        console.error("❌ Creator room not found");
        alert(`${creatorName} is not currently live. Please try again later.`);
        return;
      }
      
      console.log("🏠 Found creator room:", creatorRoom);
      
       // Don't set room URL yet - fans will get it when promoted to active
       console.log('🎯 Fan will be assigned to room when promoted:', creatorRoom.room_url);
       
       // Insert into queue
       const { error: insertError } = await sb.from("queue").insert({
         user_id: userId,
         name,
         status: "queued",
         creator_id: creatorId,
         room_name: creatorRoom.room_name || "",
         room_url: creatorRoom.room_url || "",
         room: creatorRoom.room || creatorRoom.room_name || "" // Use room field for multi-creator support
       });
       
       if (!insertError) {
         console.log(`✅ Successfully joined ${creatorName}'s queue`);
         setRole("fan");
         setViewMode("main");
         alert(`Joined ${creatorName}'s queue! You're now in the room waiting.`);
       } else {
         console.error("❌ Failed to join queue:", insertError);
         alert(`Failed to join queue: ${insertError.message}`);
       }
    } catch (error) {
      console.error("❌ Unexpected error joining queue:", error);
      alert("An unexpected error occurred. Please try again.");
    }
  };

  const nextFan = async () => {
    if (isTransitioning) return;
    setIsTransitioning(true);
    
    try {
      console.log("🔄 nextFan called - Starting transition process");
      
      // First, check if there are any queued users FOR THIS CREATOR AND ROOM
      const queueRoomName = myCreatorRoom?.name || currentRoomName;
      const { data: queuedUsers, error: queueError } = await sb
        .from("queue")
        .select("*")
        .eq("status", "queued")
        .eq("creator_id", userId)
        .eq("room", queueRoomName) // Filter by creator's specific room
        .order("enq_at", { ascending: true });
      
      console.log("Queued users for this creator:", queuedUsers, "Error:", queueError);
      
      if (!queuedUsers || queuedUsers.length === 0) {
        alert("No one else in queue!");
        return;
      }
      
      // Get current active user FOR THIS CREATOR AND ROOM
      const creatorRoomName = myCreatorRoom?.name || currentRoomName;
      const { data: activeUsers } = await sb.from("queue")
        .select("user_id, name")
        .eq("status", "active")
        .eq("creator_id", userId)
        .eq("room", creatorRoomName); // Filter by creator's specific room
      
      const currentActive = activeUsers && activeUsers.length > 0 ? activeUsers[0] : null;
      console.log("Current active user to remove:", currentActive);
      
      if (currentActive) {
        console.log(`🔴 ENDING CALL for ${currentActive.name} - marking as done`);
        
        const { error: releaseError } = await sb
          .from("queue")
          .update({ status: "done" })
          .eq("user_id", currentActive.user_id);
        
        if (releaseError) {
          console.error("Error removing current user from call:", releaseError);
          alert("Failed to end current call. Please try again.");
          return;
        }
        
        console.log(`✅ ${currentActive.name} marked as done - should be removed from call`);
      }
      
       // Step 2: Immediately admit the next person to the call (no waiting needed)
      const nextUser = queuedUsers[0];
      console.log(`🟢 ADMITTING ${nextUser.name} to the call`);
      
      const { data: promoted, error: promoteError } = await sb
        .from("queue")
        .update({ status: "active" })
        .eq("id", nextUser.id)
        .select();
      
      console.log("Promotion result:", promoted, "Error:", promoteError);
      
      if (promoteError || !promoted || promoted.length === 0) {
        console.error("Failed to admit next user to call:", promoteError);
        alert("Failed to admit next user. Please try again.");
      } else {
        console.log(`🎉 Successfully transitioned call to ${nextUser.name}`);
      }
    } finally {
      setIsTransitioning(false);
    }
  };

  const leaveFan = async () => {
    if (userId && role === "fan") {
      console.log("Fan leaving - updating status to done");
      
      // Set current user's status to "done"
      const { error: leaveError } = await sb
        .from("queue")
        .update({ status: "done" })
        .eq("user_id", userId);
      
      if (leaveError) {
        console.error("Error leaving queue:", leaveError);
      }
      
      // Find next person in the SAME ROOM's queue and promote them
      const roomToUse = currentRoomName; // Use the room the fan was in
      const { data: nextInQueue } = await sb
        .from("queue")
        .select("*")
        .eq("status", "queued")
        .eq("room", roomToUse) // Filter by specific room
        .order("enq_at", { ascending: true })
        .limit(1);
      
      if (nextInQueue && nextInQueue.length > 0) {
        console.log(`Promoting next user: ${nextInQueue[0].name}`);
        await sb
          .from("queue")
          .update({ status: "active" })
          .eq("user_id", nextInQueue[0].user_id);
      }
      
      setIsActive(false);
      setRole("");
    }
  };

  // Calendar Management Functions
  const fetchTimeSlots = async () => {
    if (!userId || userRole !== "creator") return;
    
    try {
      const { data, error } = await sb
        .from("creator_time_slots")
        .select("*")
        .eq("creator_id", userId)
        .order("slot_date", { ascending: true });
      
      if (data) setTimeSlots(data);
      if (error) console.error("Error fetching time slots:", error);
    } catch (err) {
      console.error("Time slots table doesn't exist yet. Run the SQL schema first.");
      setTimeSlots([]);
    }
  };

  const addTimeSlot = async () => {
    if (!userId || !newSlot.date || !newSlot.startTime || !newSlot.endTime) {
      alert("Please fill in all fields");
      return;
    }

    try {
      const { error } = await sb
        .from("creator_time_slots")
        .insert({
          creator_id: userId,
          slot_date: newSlot.date,
          start_time: newSlot.startTime,
          end_time: newSlot.endTime
        });

      if (error) {
        console.error("Error adding time slot:", error);
        alert("Failed to add time slot. Make sure you've run the database schema first.");
      } else {
        setNewSlot({ date: "", startTime: "", endTime: "" });
        fetchTimeSlots();
        alert("Time slot added successfully!");
      }
    } catch (err) {
      alert("Please run the calendar-schema.sql in your Supabase SQL Editor first!");
    }
  };

  const fetchBookingRequests = async () => {
    if (!userId || userRole !== "creator") return;
    
    const { data, error } = await sb
      .from("booking_requests")
      .select(`
        *,
        creator_time_slots (
          slot_date,
          start_time,
          end_time
        )
      `)
      .eq("creator_id", userId)
      .order("created_at", { ascending: false });
    
    if (data) setBookingRequests(data);
    if (error) console.error("Error fetching booking requests:", error);
  };

  const handleBookingRequest = async (requestId: number, action: "approved" | "rejected") => {
    const { error } = await sb
      .from("booking_requests")
      .update({ status: action })
      .eq("id", requestId);

    if (error) {
      console.error("Error updating booking request:", error);
      alert("Failed to update request");
    } else {
      fetchBookingRequests();
      alert(`Request ${action} successfully!`);
    }
  };

  // Fan booking request function
  const requestBooking = async (timeSlotId: number, creatorId: string, creatorName: string) => {
    if (!userId) {
      alert("Please sign in to book a session");
      return;
    }

    const message = prompt(`Send a message to ${creatorName} about your booking request:`);
    if (message === null) return; // User cancelled

    const { error } = await sb
      .from("booking_requests")
      .insert({
        fan_id: userId,
        creator_id: creatorId,
        time_slot_id: timeSlotId,
        request_message: message || "No message provided"
      });

    if (error) {
      console.error("Error creating booking request:", error);
      alert("Failed to send booking request");
    } else {
      alert("Booking request sent successfully! The creator will review it soon.");
    }
  };

  // Profile Management Functions
  const fetchCreatorProfiles = async () => {
    const { data, error } = await sb
      .from("creator_profiles")
      .select("*");
    
    if (data) setCreatorProfiles(data);
    if (error) console.error("Error fetching profiles:", error);
  };

  const createOrUpdateProfile = async () => {
    if (!userId || userRole !== "creator") return;

    const profileData = {
      creator_id: userId,
      display_name: profileForm.displayName || name,
      description: profileForm.description || "Hey there! I'm excited to connect with you."
    };

    const { error } = await sb
      .from("creator_profiles")
      .upsert(profileData);

    if (error) {
      console.error("Error updating profile:", error);
      alert("Failed to update profile");
    } else {
      fetchCreatorProfiles();
      alert("Profile updated successfully!");
    }
  };

  const openCreatorProfile = (creator: any) => {
    setSelectedCreator(creator);
    setShowProfileModal(true);
  };

  const closeCreatorProfile = () => {
    setSelectedCreator(null);
    setShowProfileModal(false);
    setSelectedTimeSlot(null);
  };

  const generateAvatarPlaceholder = (name: string) => {
    const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8'];
    const initials = name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    const colorIndex = name.length % colors.length;
    return {
      initials,
      backgroundColor: colors[colorIndex]
    };
  };

  // Creator Profile Modal Component
  const CreatorProfileModal = ({ creator, onClose }: { creator: any, onClose: () => void }) => {
    if (!creator) return null;

    const avatar = generateAvatarPlaceholder(creator.name);
    const currentDate = new Date();
    const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
    const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay();
    
    // Generate calendar days
    const calendarDays = [];
    for (let i = 0; i < firstDayOfMonth; i++) {
      calendarDays.push(null);
    }
    for (let day = 1; day <= daysInMonth; day++) {
      calendarDays.push(day);
    }

    // Check if a day has available slots
    const hasSlots = (day: number) => {
      const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      return creator.availableSlots.some((slot: any) => slot.slot_date === dateStr);
    };

    const getSlotsForDay = (day: number) => {
      const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      return creator.availableSlots.filter((slot: any) => slot.slot_date === dateStr);
    };

    return (
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.5)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1000
      }}>
        <div style={{
          backgroundColor: 'white',
          borderRadius: '12px',
          padding: '30px',
          maxWidth: '500px',
          width: '90%',
          maxHeight: '80vh',
          overflowY: 'auto',
          position: 'relative'
        }}>
          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer' }}>← Back</button>
            <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer' }}>✕</button>
          </div>

          {/* Profile Header */}
          <div style={{ textAlign: 'center', marginBottom: '30px' }}>
            <div style={{
              width: '80px',
              height: '80px',
              borderRadius: '50%',
              backgroundColor: avatar.backgroundColor,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 15px',
              fontSize: '28px',
              fontWeight: 'bold',
              color: 'white'
            }}>
              {avatar.initials}
            </div>
            <h2 style={{ margin: '0 0 5px 0' }}>{creator.name}</h2>
            <div style={{ color: creator.isLive ? '#d63384' : '#6c757d', fontWeight: 'bold' }}>
              {creator.isLive ? '🔴 LIVE NOW' : '📅 Available for booking'}
            </div>
          </div>

          {/* Description */}
          <div style={{ marginBottom: '25px', textAlign: 'center', color: '#666' }}>
            <p>{creator.profile?.description}</p>
          </div>

          {/* Live Session Button */}
          <button
            onClick={() => {
              if (creator.isLive) {
                joinCreatorQueue(creator.creator_id, creator.name);
                onClose();
              }
            }}
            disabled={!creator.isLive}
            style={{
              width: '100%',
              padding: '15px',
              border: 'none',
              borderRadius: '8px',
              fontSize: '16px',
              fontWeight: 'bold',
              cursor: creator.isLive ? 'pointer' : 'not-allowed',
              backgroundColor: creator.isLive ? '#d63384' : '#e9ecef',
              color: creator.isLive ? 'white' : '#6c757d',
              marginBottom: '30px'
            }}
          >
            {creator.isLive ? '🔴 Join Live Session' : '⚫ Not Live Right Now'}
          </button>

          {/* Calendar */}
          <div style={{ marginBottom: '20px' }}>
            <h3 style={{ marginBottom: '15px', textAlign: 'center' }}>Available Times</h3>
            <div style={{ border: '1px solid #ddd', borderRadius: '8px', padding: '15px' }}>
              <div style={{ textAlign: 'center', marginBottom: '15px', fontWeight: 'bold' }}>
                {currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '5px', textAlign: 'center' }}>
                {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => (
                  <div key={`day-header-${index}`} style={{ fontWeight: 'bold', padding: '5px' }}>{day}</div>
                ))}
                {calendarDays.map((day, index) => (
                  <div
                    key={index}
                    style={{
                      padding: '8px 4px',
                      borderRadius: '4px',
                      backgroundColor: day && hasSlots(day) ? '#e3f2fd' : 'transparent',
                      color: day && hasSlots(day) ? '#1976d2' : '#666',
                      fontWeight: day && hasSlots(day) ? 'bold' : 'normal',
                      cursor: day && hasSlots(day) ? 'pointer' : 'default',
                      fontSize: '14px'
                    }}
                    onClick={() => {
                      if (day && hasSlots(day)) {
                        const slots = getSlotsForDay(day);
                        setSelectedTimeSlot(slots[0]); // Select first slot for the day
                      }
                    }}
                  >
                    {day || ''}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Selected Time Slot */}
          {selectedTimeSlot && (
            <div style={{ marginBottom: '20px', padding: '15px', backgroundColor: '#f8f9fa', borderRadius: '8px' }}>
              <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>Selected Time:</div>
              <div>{selectedTimeSlot.slot_date} at {selectedTimeSlot.start_time} - {selectedTimeSlot.end_time}</div>
              <button
                onClick={() => {
                  requestBooking(selectedTimeSlot.id, creator.creator_id, creator.name);
                  onClose();
                }}
                style={{
                  marginTop: '10px',
                  padding: '10px 20px',
                  backgroundColor: '#28a745',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontWeight: 'bold'
                }}
              >
                Book This Slot
              </button>
            </div>
          )}

          {/* Available Slots List */}
          {creator.availableSlots.length > 0 && (
            <div>
              <h4 style={{ marginBottom: '10px' }}>All Available Slots:</h4>
              <div style={{ maxHeight: '150px', overflowY: 'auto' }}>
                {creator.availableSlots.map((slot: any) => (
                  <div key={slot.id} style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '8px 12px',
                    margin: '5px 0',
                    backgroundColor: '#f8f9fa',
                    borderRadius: '4px',
                    fontSize: '14px'
                  }}>
                    <span>{slot.slot_date} • {slot.start_time} - {slot.end_time}</span>
                    <button
                      onClick={() => {
                        requestBooking(slot.id, creator.creator_id, creator.name);
                        onClose();
                      }}
                      style={{
                        padding: '4px 12px',
                        backgroundColor: '#007bff',
                        color: 'white',
                        border: 'none',
                        borderRadius: '3px',
                        fontSize: '12px',
                        cursor: 'pointer'
                      }}
                    >
                      Book
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {creator.availableSlots.length === 0 && (
            <div style={{ textAlign: 'center', color: '#666', fontStyle: 'italic' }}>
              No available time slots at the moment.
            </div>
          )}
        </div>
      </div>
    );
  };

  // Loading state
  if (loading) {
    return (
      <div style={{padding:"50px", textAlign:"center"}}>
        <p>Loading...</p>
      </div>
    );
  }

  // Auth form
  if (!user) {
    return (
      <div style={{maxWidth:"400px", margin:"50px auto", padding:"20px"}}>
        <h1>Friendsly</h1>
        <h2>{isLogin ? "Sign In" : "Create Account"}</h2>
        
        <form onSubmit={handleAuth}>
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={{width:"100%", padding:"10px", margin:"5px 0", boxSizing:"border-box"}}
          />
          
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={{width:"100%", padding:"10px", margin:"5px 0", boxSizing:"border-box"}}
          />

          {!isLogin && (
            <>
              <input
                type="text"
                placeholder="Your Name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
                style={{width:"100%", padding:"10px", margin:"5px 0", boxSizing:"border-box"}}
              />
              
              <div style={{margin:"10px 0"}}>
                <label style={{marginRight:"20px"}}>
                  <input
                    type="radio"
                    value="fan"
                    checked={selectedRole === 'fan'}
                    onChange={(e) => setSelectedRole(e.target.value as 'fan')}
                  />
                  Fan
                </label>
                <label>
                  <input
                    type="radio"
                    value="creator"
                    checked={selectedRole === 'creator'}
                    onChange={(e) => setSelectedRole(e.target.value as 'creator')}
                  />
                  Creator
                </label>
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{width:"100%", padding:"12px", background:"#007bff", color:"white", border:"none", margin:"10px 0", cursor: loading ? "not-allowed" : "pointer"}}
          >
            {loading ? "Loading..." : (isLogin ? "Sign In" : "Create Account")}
          </button>
        </form>

        <button
          onClick={() => setIsLogin(!isLogin)}
          style={{background:"none", border:"none", color:"#007bff", cursor:"pointer"}}
        >
          {isLogin ? "Need an account? Sign Up" : "Have an account? Sign In"}
        </button>
      </div>
    );
  }

  // Active session UI (only show when actually active in a call)
  if (isActive) {
    return (
      <div>
        <div style={{background:"#333", color:"white", padding:"10px"}}>
          {role === "host" ? `🔴 ${name} - Live` : "💬 Your turn!"}
          {role === "host" && (
            <button 
              onClick={nextFan} 
              disabled={isTransitioning}
              style={{
                float:"right", 
                marginLeft:"10px",
                backgroundColor: isTransitioning ? "#999" : "#007bff",
                cursor: isTransitioning ? "not-allowed" : "pointer",
                opacity: isTransitioning ? 0.7 : 1
              }}
            >
              {isTransitioning ? "Transitioning..." : `Next (${queueCount})`}
            </button>
          )}
          {role === "fan" && <button onClick={leaveFan} style={{float:"right", marginLeft:"10px", background:"#666"}}>Leave</button>}
          <button onClick={() => sb.auth.signOut()} style={{float:"right", background:"#666", marginLeft:"10px"}}>Sign Out</button>
        </div>
        {/* Debug info - remove this later */}
        <div style={{background:"#f0f0f0", padding:"10px", fontSize:"12px", borderBottom:"1px solid #ccc"}}>
          🔍 <strong>Debug Info:</strong><br/>
          Room URL: {currentRoomUrl || "No URL set"}<br/>
          Room Name: {currentRoomName || "No name set"}<br/>
          User Role: {userRole} | Active Role: {role}
        </div>
        {currentRoomUrl ? (
          <iframe src={currentRoomUrl} 
                  allow="camera; microphone" style={{width:"100%",height:"87vh",border:0}}
                  onLoad={() => console.log("🎬 Iframe loaded successfully with URL:", currentRoomUrl)}
                  onError={() => console.error("❌ Iframe failed to load URL:", currentRoomUrl)} />
        ) : (
          <div style={{display:"flex", alignItems:"center", justifyContent:"center", height:"87vh", background:"#f5f5f5"}}>
            <div style={{textAlign:"center", color:"#666"}}>
              <h3>Waiting for room...</h3>
              <p>Please wait while we set up your session.</p>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Explore creators view
  if (viewMode === "explore") {
    return (
      <div style={{padding:"20px"}}>
        <button 
          onClick={() => setViewMode("main")} 
          style={{marginBottom:"20px", padding:"10px", background:"#666", color:"white", border:"none", borderRadius:"4px"}}
        >
          ← Back
        </button>
        <h2>👥 All Creators</h2>
        {liveCreators.length === 0 ? (
          <div style={{textAlign:"center", padding:"50px"}}>
            <p>No creators available right now</p>
            <p>Check back later!</p>
          </div>
        ) : (
          <div style={{display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(280px, 1fr))", gap:"20px"}}>
            {liveCreators.map(creator => {
              const avatar = generateAvatarPlaceholder(creator.name);
              return (
                <div 
                  key={creator.id} 
                  onClick={() => openCreatorProfile(creator)}
                  style={{
                    border:"1px solid #ddd", 
                    padding:"20px", 
                    borderRadius:"12px",
                    backgroundColor: creator.isLive ? "#fff3cd" : "#f9f9f9",
                    cursor: "pointer",
                    transition: "transform 0.2s, box-shadow 0.2s"
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = "translateY(-2px)";
                    e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.1)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = "translateY(0)";
                    e.currentTarget.style.boxShadow = "none";
                  }}
                >
                  {/* Avatar and Name */}
                  <div style={{ display: "flex", alignItems: "center", marginBottom: "15px" }}>
                    <div style={{
                      width: "50px",
                      height: "50px",
                      borderRadius: "50%",
                      backgroundColor: avatar.backgroundColor,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "18px",
                      fontWeight: "bold",
                      color: "white",
                      marginRight: "15px"
                    }}>
                      {avatar.initials}
                    </div>
                    <div>
                      <h3 style={{ margin: "0 0 5px 0", fontSize: "18px" }}>{creator.name}</h3>
                      <div style={{ 
                        color: creator.isLive ? "#d63384" : "#6c757d", 
                        fontSize: "14px",
                        fontWeight: "bold"
                      }}>
                        {creator.isLive ? "🔴 LIVE NOW" : "📅 Available"}
                      </div>
                    </div>
                  </div>

                  {/* Quick Info */}
                  <div style={{ color: "#666", fontSize: "14px", marginBottom: "15px" }}>
                    {creator.profile?.description?.slice(0, 80)}{creator.profile?.description?.length > 80 ? "..." : ""}
                  </div>

                  {/* Quick Stats and Actions */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "12px", color: "#888" }}>
                    <span>{creator.availableSlots.length} slots available</span>
                    {creator.isLive ? (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          joinCreatorQueue(creator.creator_id, creator.name);
                        }}
                        style={{
                          padding: "4px 8px",
                          backgroundColor: "#dc3545",
                          color: "white",
                          border: "none",
                          borderRadius: "3px",
                          fontSize: "10px",
                          fontWeight: "bold",
                          cursor: "pointer"
                        }}
                      >
                        Join Queue
                      </button>
                    ) : (
                      <span>Click to view profile →</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        
        {/* Profile Modal */}
        {showProfileModal && selectedCreator && (
          <CreatorProfileModal 
            creator={selectedCreator} 
            onClose={closeCreatorProfile} 
          />
        )}
      </div>
    );
  }

  // Calendar management view
  if (viewMode === "calendar") {
    return (
      <div style={{padding:"20px"}}>
        <button 
          onClick={() => setViewMode("main")} 
          style={{marginBottom:"20px", padding:"10px", background:"#666", color:"white", border:"none", borderRadius:"4px"}}
        >
          ← Back
        </button>
        <h2>📅 Calendar Management</h2>
        
        {/* Profile Edit Section */}
        <div style={{marginBottom:"30px", padding:"20px", border:"1px solid #ddd", borderRadius:"8px"}}>
          <h3>Edit Your Profile</h3>
          <div style={{display:"flex", flexDirection:"column", gap:"15px"}}>
            <input
              type="text"
              placeholder="Display Name"
              value={profileForm.displayName}
              onChange={(e) => setProfileForm({...profileForm, displayName: e.target.value})}
              style={{padding:"10px", border:"1px solid #ccc", borderRadius:"4px"}}
            />
            <textarea
              placeholder="Tell fans about yourself..."
              value={profileForm.description}
              onChange={(e) => setProfileForm({...profileForm, description: e.target.value})}
              rows={3}
              style={{padding:"10px", border:"1px solid #ccc", borderRadius:"4px", resize:"vertical"}}
            />
            <button
              onClick={createOrUpdateProfile}
              style={{padding:"10px 20px", background:"#007bff", color:"white", border:"none", borderRadius:"4px", cursor:"pointer"}}
            >
              Update Profile
            </button>
          </div>
        </div>

        {/* Add Time Slot Section */}
        <div style={{marginBottom:"30px", padding:"20px", border:"1px solid #ddd", borderRadius:"8px"}}>
          <h3>Add New Time Slot</h3>
          <div style={{display:"flex", gap:"10px", alignItems:"center", flexWrap:"wrap"}}>
            <input
              type="date"
              value={newSlot.date}
              onChange={(e) => setNewSlot({...newSlot, date: e.target.value})}
              style={{padding:"8px", border:"1px solid #ccc", borderRadius:"4px"}}
            />
            <input
              type="time"
              value={newSlot.startTime}
              onChange={(e) => setNewSlot({...newSlot, startTime: e.target.value})}
              style={{padding:"8px", border:"1px solid #ccc", borderRadius:"4px"}}
            />
            <span>to</span>
            <input
              type="time"
              value={newSlot.endTime}
              onChange={(e) => setNewSlot({...newSlot, endTime: e.target.value})}
              style={{padding:"8px", border:"1px solid #ccc", borderRadius:"4px"}}
            />
            <button
              onClick={addTimeSlot}
              style={{padding:"8px 16px", background:"green", color:"white", border:"none", borderRadius:"4px"}}
            >
              Add Slot
            </button>
          </div>
        </div>

        {/* Time Slots List */}
        <div style={{marginBottom:"30px"}}>
          <h3>Your Available Time Slots</h3>
          {timeSlots.length === 0 ? (
            <p>No time slots added yet.</p>
          ) : (
            <div style={{display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(250px, 1fr))", gap:"15px"}}>
              {timeSlots.map(slot => (
                <div key={slot.id} style={{
                  border:"1px solid #ddd",
                  padding:"15px",
                  borderRadius:"8px",
                  backgroundColor: slot.is_available ? "#f9f9f9" : "#ffeeee"
                }}>
                  <div><strong>{slot.slot_date}</strong></div>
                  <div>{slot.start_time} - {slot.end_time}</div>
                  <div style={{fontSize:"12px", color:"#666"}}>
                    {slot.is_available ? "Available" : "Booked"}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Booking Requests */}
        <div>
          <h3>Booking Requests</h3>
          {bookingRequests.length === 0 ? (
            <p>No booking requests yet.</p>
          ) : (
            <div style={{display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(300px, 1fr))", gap:"15px"}}>
              {bookingRequests.map(request => (
                <div key={request.id} style={{
                  border:"1px solid #ddd",
                  padding:"15px",
                  borderRadius:"8px",
                  backgroundColor: request.status === 'pending' ? "#fff3cd" : "#d4edda"
                }}>
                  <div><strong>Fan Request</strong></div>
                  <div>Date: {request.creator_time_slots?.slot_date}</div>
                  <div>Time: {request.creator_time_slots?.start_time} - {request.creator_time_slots?.end_time}</div>
                  <div>Message: {request.request_message}</div>
                  <div>Status: <strong>{request.status}</strong></div>
                  
                  {request.status === 'pending' && (
                    <div style={{marginTop:"10px", display:"flex", gap:"10px"}}>
                      <button
                        onClick={() => handleBookingRequest(request.id, 'approved')}
                        style={{padding:"5px 10px", background:"green", color:"white", border:"none", borderRadius:"4px"}}
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => handleBookingRequest(request.id, 'rejected')}
                        style={{padding:"5px 10px", background:"red", color:"white", border:"none", borderRadius:"4px"}}
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Main dashboard
  return (
    <div style={{padding:"50px", textAlign:"center"}}>
      <div style={{position:"absolute", top:"10px", right:"10px"}}>
        <span style={{marginRight:"10px"}}>{name} ({userRole})</span>
        <button onClick={() => sb.auth.signOut()} style={{padding:"5px 10px", background:"#666", color:"white", border:"none"}}>
          Sign Out
        </button>
      </div>
      
      <h1>Friendsly</h1>
      
      {userRole === "creator" && (
        <>
          <button onClick={goLive} style={{padding:"20px", margin:"10px", background:"red", color:"white", border:"none"}}>
            Go Live
          </button>
          <button 
            onClick={() => setViewMode("calendar")} 
            style={{padding:"20px", margin:"10px", background:"purple", color:"white", border:"none"}}
          >
            📅 Manage Calendar
          </button>
          <button 
            onClick={() => {
              fetchAllCreators();
              setViewMode("explore");
            }} 
            style={{padding:"20px", margin:"10px", background:"orange", color:"white", border:"none"}}
          >
            👀 Preview My Profile
          </button>
        </>
      )}
      
      {userRole === "fan" && (
        <>
          <button 
            onClick={() => {
              fetchAllCreators();
              setViewMode("explore");
            }} 
            style={{padding:"20px", margin:"10px", background:"blue", color:"white", border:"none"}}
          >
            Explore Creators
          </button>
          <button onClick={joinQueue} style={{padding:"20px", margin:"10px", background:"green", color:"white", border:"none"}}>
            Join Queue
          </button>
        </>
      )}
      
      {role === "fan" && (
        <div style={{marginTop:"30px", padding:"20px", backgroundColor:"#f8f9fa", borderRadius:"8px", border:"1px solid #dee2e6"}}>
          <h3 style={{margin:"0 0 10px 0", color:"#495057"}}>🎯 You're in the queue!</h3>
          <p style={{margin:"0", fontSize:"16px", color:"#6c757d"}}>
            {queuePosition > 0 ? `${queuePosition} people in front of you` : "You're next in line!"}
          </p>
          <p style={{margin:"5px 0 0 0", fontSize:"14px", color:"#868e96"}}>
            You'll automatically be connected to the call when it's your turn.
          </p>
        </div>
      )}
    </div>
  );
}