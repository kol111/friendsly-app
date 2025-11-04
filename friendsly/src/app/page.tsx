"use client";
import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { sb } from "./supabase";
import { 
  Header, 
  Container, 
  AuthForm, 
  Button, 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle,
  Input,
  Badge,
  EnhancedCreatorProfile,
  CreatorProfileSetup,
  LandingPage,
  QueueWaitingRoom,
  UpcomingSessions,
  SessionNotification,
  useSessionNotifications,
  PaymentSetupModal,
  CallCostConfirmation,
  CallSummary,
  CallHistory
} from "@/components";
import { Calendar, Video, Users, Clock, Star, CheckCircle, X, DollarSign } from "lucide-react";
import RoomManager from "@/lib/roomManager";

export default function Page() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // Auth states
  const [user, setUser] = useState<any>(null);
  const [userRole, setUserRole] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  
  // Success message state
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  
  // Existing states
  const [role, setRole] = useState("");
  const [name, setName] = useState("");
  const [userId, setUserId] = useState<string>("");
  const [isActive, setIsActive] = useState(false);
  const [queueCount, setQueueCount] = useState(0);
  const [queuePosition, setQueuePosition] = useState(0);
  const [callStable, setCallStable] = useState(false); // Prevent UI flicker during call transitions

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
  const [showEnhancedProfile, setShowEnhancedProfile] = useState(false);
  const [creatorProfiles, setCreatorProfiles] = useState<any[]>([]);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<any>(null);
  const [showTimeSlotModal, setShowTimeSlotModal] = useState(false);
  const [timeSlotModalCreator, setTimeSlotModalCreator] = useState<any>(null);
  
  // Session notification state
  const [allUserSessions, setAllUserSessions] = useState<any[]>([]);
  
  // Use session notifications hook
  const { activeNotification, handleJoin, handleDismiss } = useSessionNotifications(
    userId || '',
    userRole as 'creator' | 'fan',
    allUserSessions,
    (session) => {
      // Handle joining session from notification
      console.log('🔔 Joining session from notification:', session);
      // You can add the join session logic here
    }
  );
  const [profileForm, setProfileForm] = useState({ displayName: "", description: "" });
  const [queueCreatorName, setQueueCreatorName] = useState<string>("");
  const [queueCreatorId, setQueueCreatorId] = useState<string>("");
  const [queueRoomName, setQueueRoomName] = useState<string>("");

  // Auth form states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [selectedRole, setSelectedRole] = useState<"creator" | "fan">("fan");
  const [isLogin, setIsLogin] = useState(true);
  
  // Landing page state
  const [showLandingPage, setShowLandingPage] = useState(true);

  // Billing/Payment states
  const [showPaymentSetup, setShowPaymentSetup] = useState(false);
  const [showCallCostConfirmation, setShowCallCostConfirmation] = useState(false);
  const [showCallSummary, setShowCallSummary] = useState(false);
  const [showCallHistory, setShowCallHistory] = useState(false);
  const [pendingJoinCreator, setPendingJoinCreator] = useState<{id: string, name: string, rate: number} | null>(null);
  const [activeCallSessionId, setActiveCallSessionId] = useState<number | null>(null);
  const [callSummaryData, setCallSummaryData] = useState<any>(null);

  // Generate a session ID for this browser session
  const getSessionId = () => {
    let sessionId = localStorage.getItem('friendsly_session_id');
    if (!sessionId) {
      sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      localStorage.setItem('friendsly_session_id', sessionId);
    }
    return sessionId;
  };

  // Initialize auth
  useEffect(() => {
    let isMounted = true;
    const fallbackTimer = window.setTimeout(() => {
      if (isMounted) {
        setLoading(false);
      }
    }, 2500);

    const getSession = async () => {
      try {
        const { data: { session }, error } = await sb.auth.getSession();
        if (error) {
          throw error;
        }

        if (session?.user && isMounted) {
          setUser(session.user);
          const role = session.user.user_metadata?.role || "fan";
          setUserRole(role);
          setName(session.user.user_metadata?.name || session.user.email?.split('@')[0] || "User");
          setUserId(session.user.id);
        }
      } catch (err) {
        console.error("Failed to initialize auth session", err);
        if (isMounted) {
          setAuthError(err instanceof Error ? err.message : "Unable to contact authentication service. Please try again.");
        }
      } finally {
        if (isMounted) {
          window.clearTimeout(fallbackTimer);
          setLoading(false);
        }
      }
    };

    getSession();

    // Check for success message from profile setup
    const profileStatus = searchParams.get('profile');
    if (profileStatus === 'success') {
      setShowSuccessMessage(true);
      // Clear the URL parameter
      router.replace('/', undefined);
      // Auto-hide success message after 5 seconds
      setTimeout(() => setShowSuccessMessage(false), 5000);
    }

    let subscription: { unsubscribe: () => void } | null = null;

    try {
      const { data: { subscription: authSubscription } } = sb.auth.onAuthStateChange((event, session) => {
        if (!isMounted) {
          return;
        }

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
          
          // End live session if creator was live
          if (userRole === "creator" && role === "host") {
            console.log("🛑 Creator signing out - ending live session");
            // End live session without showing alerts since user is signing out
            sb.rpc('end_creator_live_session', { p_creator_id: userId })
              .then(({ error }) => {
                if (error) {
                  console.error("Failed to end live session on signout:", error);
                  // Fallback cleanup
                  sb.from("creator_profiles")
                    .update({ is_live: false, live_session_ended_at: new Date().toISOString() })
                    .eq("creator_id", userId);
                  sb.from("queue")
                    .update({ status: "done", left_at: new Date().toISOString() })
                    .eq("creator_id", userId)
                    .in("status", ["host", "queued", "active"]);
                }
              });
          }
        }
      });
      subscription = authSubscription;
    } catch (err) {
      console.error("Failed to subscribe to auth state changes", err);
      if (isMounted) {
        setAuthError("Unable to connect to authentication service. Trying again soon.");
      }
    }

    return () => {
      isMounted = false;
      window.clearTimeout(fallbackTimer);
      subscription?.unsubscribe();
    };
  }, [searchParams, router, userRole, role, userId]);

  // Restore queue state on page load for fans
  useEffect(() => {
    if (!userId || userRole !== 'fan') return;

    const restoreQueueState = async () => {
      try {
        console.log('🔄 Restoring queue state for user:', userId);
        
        const sessionId = getSessionId();
        
        // Use the new restore function to get queue state
        const { data: queueStateData, error } = await sb.rpc('restore_queue_state', {
          p_user_id: userId,
          p_session_id: sessionId
        });

        if (error) {
          console.error('Error restoring queue state:', error);
          console.log('Using fallback queue restoration method');
          
          // Fallback to manual query if function doesn't exist
          const { data: queueData, error: fallbackError } = await sb
            .from('queue')
            .select('*')
            .eq('user_id', userId)
            .in('status', ['queued', 'active'])
            .order('enq_at', { ascending: false })
            .limit(1);

          if (!fallbackError && queueData && queueData.length > 0) {
            const queueEntry = queueData[0];
            console.log('✅ Found existing queue entry (fallback):', queueEntry);

            // Update session ID for this entry
            await sb
              .from('queue')
              .update({ 
                session_id: sessionId,
                last_seen: new Date().toISOString()
              })
              .eq('id', queueEntry.id);

            // Calculate queue position if still queued
            let position = 0;
            if (queueEntry.status === 'queued') {
              const { count } = await sb
                .from('queue')
                .select('*', { count: 'exact', head: true })
                .eq('status', 'queued')
                .eq('creator_id', queueEntry.creator_id)
                .eq('room', queueEntry.room || queueEntry.room_name || '')
                .lt('enq_at', queueEntry.enq_at);
              
              position = count || 0;
            }

            // Restore state
            setRole('fan');
            setQueuePosition(position);
            setQueueCreatorName(queueEntry.name?.replace(' (LIVE)', '') || 'Creator');
            setQueueCreatorId(queueEntry.creator_id);
            setQueueRoomName(queueEntry.room_name || queueEntry.room || '');
            
            if (queueEntry.status === 'active') {
              setIsActive(true);
              setCurrentRoomUrl(queueEntry.room_url || '');
              setCurrentRoomName(queueEntry.room_name || '');
            }
          }
          return;
        }

        if (queueStateData && queueStateData.length > 0) {
          const queueState = queueStateData[0];
          console.log('✅ Restored queue state:', queueState);

          // Restore all queue-related state
          setRole('fan');
          setQueuePosition(queueState.queue_position || 0);
          setQueueCreatorName(queueState.creator_name || 'Creator');
          setQueueCreatorId(queueState.creator_id);
          setQueueRoomName(queueState.room_name || '');
          
          if (queueState.status === 'active') {
            setIsActive(true);
            setCurrentRoomUrl(queueState.room_url || '');
            setCurrentRoomName(queueState.room_name || '');
          }
        } else {
          console.log('No active queue entries found');
        }
      } catch (err) {
        console.error('Unexpected error restoring queue state:', err);
      }
    };

    // Delay restoration slightly to ensure auth is fully loaded
    const timer = setTimeout(restoreQueueState, 1000);
    return () => clearTimeout(timer);
  }, [userId, userRole]);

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
              console.log('Setting user to active and role to fan');
              
              // Stabilize the UI during transition
              setCallStable(false);
              
              // Find the creator's room info (no token needed for public rooms)
              const { data: creatorDataArray } = await sb
                .from("queue")
                .select("room_name, room_url")
                .eq("creator_id", payload.new.creator_id)
                .eq("status", "host")
                .order("enq_at", { ascending: false });

              const creatorData = creatorDataArray && creatorDataArray.length > 0 ? creatorDataArray[0] : null;
              
              if (creatorData && creatorData.room_url) {
                console.log('🎯 Found creator room:', creatorData.room_url);
                console.log('🎯 Creator room name:', creatorData.room_name);
                
                // Update call session start time if we have an active call session
                if (activeCallSessionId) {
                  await sb
                    .from("call_sessions")
                    .update({ 
                      call_started_at: new Date().toISOString(),
                      status: 'active'
                    })
                    .eq("id", activeCallSessionId);
                  console.log('💳 Call billing started for session:', activeCallSessionId);
                }
                
                // Set all states at once to prevent UI flicker
                setCurrentRoomUrl(creatorData.room_url);
                setCurrentRoomName(creatorData.room_name);
                setDailyToken(""); // No token needed for public rooms
                setIsActive(true);
                setRole("fan"); // Ensure role is set when promoted
                
                // Stabilize UI after a short delay
                setTimeout(() => {
                  setCallStable(true);
                }, 1000);
                
                console.log('🎯 Fan assigned to room:', creatorData.room_url);
                console.log('🎯 Fan room name:', creatorData.room_name);
                console.log('✅ Fan successfully assigned to creator room');
              } else {
                console.error('❌ Could not find creator room information');
                console.error('❌ Creator data received:', creatorData);
                console.error('❌ Creator data array:', creatorDataArray);
                console.error('❌ Payload received:', payload);
                console.error('❌ This fan may not be able to join the call');
                
                // Still set as active even if room info is missing
                setIsActive(true);
                setRole("fan");
              }
            } else if (newStatus === 'done') {
              // Fan was kicked out or finished
              console.log('Setting user to inactive and clearing role');
              
              // Clear all call-related states at once
              setIsActive(false);
              setRole("");
              setDailyToken(""); // Clear token
              setCurrentRoomUrl("");
              setCurrentRoomName("");
              setCallStable(false);
              setQueuePosition(0); // Clear queue position
              setQueueCreatorName(""); // Clear creator name
              setQueueCreatorId(""); // Clear creator ID
              setQueueRoomName(""); // Clear room name
            }
          } else if (payload.eventType === 'DELETE') {
            // Fan was removed from queue
            console.log('User deleted from queue');
            
            // Clear all call-related states at once
            setIsActive(false);
            setRole("");
            setDailyToken(""); // Clear token
            setCurrentRoomUrl("");
            setCurrentRoomName("");
            setCallStable(false);
            setQueuePosition(0); // Clear queue position
            setQueueCreatorName(""); // Clear creator name
            setQueueCreatorId(""); // Clear creator ID
            setQueueRoomName(""); // Clear room name
          }
        }
      )
      .subscribe();

    // Reduced polling frequency as backup - only check every 10 seconds instead of 3
    const checkStatus = async () => {
      // Only poll if we're not already in an active call to avoid conflicts
      if (isActive && currentRoomUrl) {
        console.log('Skipping polling check - user already in active call');
        return;
      }

      const { data, error } = await sb.from("queue").select("status, room_name, room_url, creator_id").eq("user_id", userId);
      console.log('Polling check - queue data:', data);
      console.log('Polling check - error:', error);
      
      // Get the most recent entry for this user
      const latestEntry = data && data.length > 0 ? data[data.length - 1] : null;
      
      if (latestEntry?.status === "active" && !isActive) {
        console.log('Polling: Setting user to active');
        
        // Get creator room info if not already set
        if (latestEntry.room_url && !currentRoomUrl) {
          setCurrentRoomUrl(latestEntry.room_url);
          setCurrentRoomName(latestEntry.room_name || "");
        }
        
        setIsActive(true);
        setRole("fan"); // Ensure role is set
      } else if ((latestEntry?.status === "done" || !latestEntry) && isActive) {
        console.log('Polling: Setting user to inactive');
        setIsActive(false);
        setRole("");
        setCurrentRoomUrl("");
        setCurrentRoomName("");
      }
    };

    // Initial check
    checkStatus();
    // Reduced polling frequency from 3s to 10s to prevent too frequent refreshes
    const interval = setInterval(checkStatus, 10000);

    return () => {
      subscription.unsubscribe();
      clearInterval(interval);
    };
  }, [userId, userRole, isActive, currentRoomUrl]); // Added dependencies to prevent unnecessary re-runs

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
    if (role !== "fan" || !userId || isActive) return; // Don't poll position if already in call

    const fetchQueuePosition = async () => {
      console.log('🔍 Fetching queue position for user:', userId);
      
      // First get the current user's enq_at timestamp, creator_id, and room
      const { data: queuedUsers, error: queueError } = await sb
        .from("queue")
        .select("enq_at, creator_id, room")
        .eq("user_id", userId)
        .eq("status", "queued");

      console.log('📊 Queue position query result:', { queuedUsers, queueError });

      const currentUser = queuedUsers && queuedUsers.length > 0 ? queuedUsers[0] : null;

      if (currentUser) {
        console.log('👤 Current user in queue:', currentUser);
        
        // Count how many people joined before this user in the SAME creator's room
        const { count, error: countError } = await sb
          .from("queue")
          .select("*", { count: 'exact', head: true })
          .eq("status", "queued")
          .eq("creator_id", currentUser.creator_id)
          .eq("room", currentUser.room) // Filter by specific room
          .lt("enq_at", currentUser.enq_at);

        console.log('🔢 Position count result:', { count, countError });
        setQueuePosition(count || 0);
      } else {
        console.log('❌ User not found in queue, clearing position');
        // User is no longer in queue, clear position
        setQueuePosition(0);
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
          // Only update position if not in active call
          if (!isActive) {
            fetchQueuePosition();
          }
        }
      )
      .subscribe();

    fetchQueuePosition();
    // Increased interval from 3s to 8s to reduce polling frequency
    const interval = setInterval(() => {
      if (!isActive) {
        fetchQueuePosition();
      }
    }, 8000);

    return () => {
      subscription.unsubscribe();
      clearInterval(interval);
    };
  }, [role, userId, isActive]); // Added isActive to dependencies

  // Auth functions
  const handleAuth = async (
    authData: {
      email: string;
      password: string;
      displayName?: string;
      role?: "creator" | "fan";
    }
  ) => {
    setLoading(true);
    setAuthError(null);

    try {
      if (isLogin) {
        const { error } = await sb.auth.signInWithPassword({
          email: authData.email,
          password: authData.password,
        });
        if (error) throw error;
      } else {
        const { error } = await sb.auth.signUp({
          email: authData.email,
          password: authData.password,
          options: {
            data: {
              name: authData.displayName,
              role: authData.role || "fan"
            }
          }
        });
        if (error) throw error;
        alert("Check your email for verification!");
      }
    } catch (error: any) {
      setAuthError(error.message || "Authentication failed");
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
      
      // Create unique Daily.co room for this creator using RoomManager
      const roomResult = await RoomManager.createLiveRoom(userId);
      
      // Set creator's own room state (works with both success and fallback)
      setMyCreatorRoom({ url: roomResult.roomUrl!, name: roomResult.roomName! });
      setCurrentRoomUrl(roomResult.roomUrl!);
      setCurrentRoomName(roomResult.roomName!);
      setDailyToken(""); // No token needed for public rooms
      
      console.log("✅ Room ready:", roomResult.roomUrl);
      
      // Mark creator as live in creator_profiles table
      console.log("💾 Updating creator profile live status...");
      const { error: profileError } = await sb.rpc('start_creator_live_session', {
        p_creator_id: userId
      });
      
      if (profileError) {
        console.error("❌ Failed to start live session in profile:", profileError);
        // Fallback to direct update if function doesn't exist yet
        await sb
          .from("creator_profiles")
          .upsert({
            creator_id: userId,
            is_live: true,
            live_session_started_at: new Date().toISOString()
          });
        console.log("✅ Creator profile updated with fallback method");
      } else {
        console.log("✅ Creator live session started in profile");
      }
      
      // Mark creator as live in the queue system (for backward compatibility)
      console.log("💾 Inserting creator as live in queue database...");
      const { data: insertResult, error: insertError } = await sb.from("queue").insert({
        user_id: userId,
        name: name + " (LIVE)",
        status: "host",
        creator_id: userId,
        room_name: roomResult.roomName!,
        room_url: roomResult.roomUrl!,
        room: roomResult.roomName! // Add room identifier for multi-creator support
      }).select();
      
      if (insertError) {
        console.error("❌ Failed to mark creator as live in queue:", insertError);
        throw new Error("Failed to mark creator as live");
      } else {
        console.log("✅ Creator marked as live in queue database:", insertResult);
      }
      
      setRole("host");
      setIsActive(true);
      
      console.log("Creator is now live with room:", currentRoomUrl);
    } catch (error) {
      console.error("Error going live:", error);
      alert("Failed to go live. Please try again.");
    }
  };

  const endLiveSession = async () => {
    if (userRole !== "creator" || role !== "host") {
      alert("Only live creators can end their session!");
      return;
    }
    
    try {
      console.log("🛑 Ending live session...");
      
      // End live session in creator_profiles table
      const { error: profileError } = await sb.rpc('end_creator_live_session', {
        p_creator_id: userId
      });
      
      if (profileError) {
        console.error("❌ Failed to end live session in profile:", profileError);
        // Fallback to direct update if function doesn't exist yet
        await sb
          .from("creator_profiles")
          .update({
            is_live: false,
            live_session_ended_at: new Date().toISOString()
          })
          .eq("creator_id", userId);
        
        // Also clean up queue entries manually
        await sb
          .from("queue")
          .update({ 
            status: "done", 
            left_at: new Date().toISOString() 
          })
          .eq("creator_id", userId)
          .eq("status", "host");
        
        // Mark all queued users for this creator as done
        await sb
          .from("queue")
          .update({ 
            status: "done", 
            left_at: new Date().toISOString() 
          })
          .eq("creator_id", userId)
          .in("status", ["queued", "active"]);
        
        console.log("✅ Live session ended with fallback method");
      } else {
        console.log("✅ Live session ended successfully");
      }
      
      // Reset local state
      setRole("");
      setIsActive(false);
      setCurrentRoomUrl("");
      setCurrentRoomName("");
      setMyCreatorRoom(null);
      setQueueCount(0);
      
      console.log("✅ Creator is no longer live");
      alert("Live session ended successfully!");
      
    } catch (error) {
      console.error("Error ending live session:", error);
      alert("Failed to end live session. Please try again.");
    }
  };

  // Fetch all creators with their availability
  const fetchAllCreators = async () => {
    // Get all creator profiles first (this is our primary source of truth)
    const { data: profiles } = await sb
      .from("creator_profiles")
      .select("*");

    if (!profiles || profiles.length === 0) {
      console.log("No creator profiles found");
      setLiveCreators([]);
      return;
    }

    // Get queue creators for backward compatibility
    const { data: queueCreators } = await sb
      .from("queue")
      .select("creator_id, name")
      .not("creator_id", "is", null);

    // Try to get time slots (might fail if tables don't exist)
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

    // Get live status from queue for backward compatibility (in case is_live field doesn't exist yet)
    const { data: queueLiveStatus } = await sb
      .from("queue")
      .select("creator_id, name, id, enq_at")
      .eq("status", "host")
      .order("enq_at", { ascending: false });

    // Build creator profiles using creator_profiles as primary source
    const creatorsWithStatus = profiles.map(profile => {
      const availableSlots = timeSlots?.filter((slot: any) => slot.creator_id === profile.creator_id) || [];
      const queueLiveData = queueLiveStatus?.find(live => live.creator_id === profile.creator_id);
      const creatorName = profile.display_name || queueCreators?.find((c: any) => c.creator_id === profile.creator_id)?.name?.replace(" (LIVE)", "") || `Creator`;
      
      // Use is_live from profile if available, otherwise fall back to queue status
      const isLive = profile.is_live !== undefined ? profile.is_live : !!queueLiveData;
      
      return {
        id: profile.creator_id,
        creator_id: profile.creator_id,
        name: creatorName,
        isLive: isLive,
        liveData: queueLiveData,
        availableSlots: availableSlots.slice(0, 3),
        profile: {
          ...profile,
          display_name: creatorName,
          description: profile.description || "Hey there! I'm excited to connect with you."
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

  // Join a specific creator's queue with billing
  const joinCreatorQueue = async (creatorId: string, creatorName: string) => {
    try {
      console.log(`🎯 Attempting to join ${creatorName}'s queue (${creatorId})`);
      
      // Step 1: Fetch creator's pricing
      const { data: creatorProfile, error: profileError } = await sb
        .from("creator_profiles")
        .select("live_rate_per_minute")
        .eq("creator_id", creatorId)
        .single();

      if (profileError || !creatorProfile) {
        alert("Could not load creator pricing. Please try again.");
        return;
      }

      const ratePerMinute = creatorProfile.live_rate_per_minute || 5.00;

      // Step 2: Check if fan has payment method on file
      const { data: paymentMethod } = await sb
        .from("user_payment_methods")
        .select("*")
        .eq("user_id", userId)
        .eq("is_default", true)
        .single();

      if (!paymentMethod) {
        // Show payment setup modal
        setPendingJoinCreator({ id: creatorId, name: creatorName, rate: ratePerMinute });
        setShowPaymentSetup(true);
        return;
      }

      // Step 3: Show cost confirmation modal
      setPendingJoinCreator({ id: creatorId, name: creatorName, rate: ratePerMinute });
      setShowCallCostConfirmation(true);

    } catch (error) {
      console.error("❌ Unexpected error joining queue:", error);
      alert("An unexpected error occurred. Please try again.");
    }
  };

  // Complete queue join after payment authorization
  const completeQueueJoin = async () => {
    if (!pendingJoinCreator) return;

    try {
      setShowCallCostConfirmation(false);
      
      const { id: creatorId, name: creatorName, rate: ratePerMinute } = pendingJoinCreator;

      // Check if user is already in any queue
      const { data: existingQueue } = await sb
        .from("queue")
        .select("*")
        .eq("user_id", userId)
        .in("status", ["queued", "active"]);
      
      if (existingQueue && existingQueue.length > 0) {
        console.log("⚠️ User already in a queue, removing from previous queue");
        await sb
          .from("queue")
          .update({ status: "done", left_at: new Date().toISOString() })
          .eq("user_id", userId)
          .in("status", ["queued", "active"]);
      }
      
      // Get the creator's room info
      const { data: creatorRooms, error: roomError } = await sb
        .from("queue")
        .select("room_name, room_url, room")
        .eq("creator_id", creatorId)
        .eq("status", "host")
        .order("enq_at", { ascending: false })
        .limit(1);
      
      if (roomError || !creatorRooms || creatorRooms.length === 0) {
        alert("Could not find creator's room. Please try again.");
        setPendingJoinCreator(null);
        return;
      }
      
      const creatorRoom = creatorRooms[0];

      // Pre-authorize payment via API
      const authResponse = await fetch('/api/payment/authorize-call', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fanId: userId,
          creatorId,
          sessionType: 'live',
          ratePerMinute,
          estimatedMaxMinutes: 30
        })
      });

      const authResult = await authResponse.json();

      if (!authResult.success) {
        alert(`Payment authorization failed: ${authResult.error}`);
        setPendingJoinCreator(null);
        return;
      }

      // Store call session ID for later billing
      setActiveCallSessionId(authResult.callSessionId);

      // Insert into queue with session tracking
      const sessionId = getSessionId();
      const { error: insertError, data: queueEntry } = await sb.from("queue").insert({
        user_id: userId,
        name,
        status: "queued",
        creator_id: creatorId,
        room_name: creatorRoom.room_name || "",
        room_url: creatorRoom.room_url || "",
        room: creatorRoom.room || creatorRoom.room_name || "",
        session_id: sessionId,
        last_seen: new Date().toISOString()
      }).select();
      
      if (!insertError && queueEntry) {
        // Update call_sessions with queue_entry_id
        await sb
          .from("call_sessions")
          .update({ queue_entry_id: queueEntry[0].id })
          .eq("id", authResult.callSessionId);

        console.log(`✅ Successfully joined ${creatorName}'s queue with payment authorized`);
        setRole("fan");
        setQueueCreatorName(creatorName);
        setQueueCreatorId(creatorId);
        setQueueRoomName(creatorRoom.room || creatorRoom.room_name || "");
        setViewMode("main");
        setPendingJoinCreator(null);
      } else {
        console.error("❌ Failed to join queue:", insertError);
        alert(`Failed to join queue: ${insertError?.message}`);
        setPendingJoinCreator(null);
      }
    } catch (error) {
      console.error("❌ Unexpected error completing queue join:", error);
      alert("An unexpected error occurred. Please try again.");
      setPendingJoinCreator(null);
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
      
      // Step 2: Wait for current user to be fully disconnected
      console.log("⏳ Waiting 3 seconds for current user to fully disconnect...");
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // Step 3: Now admit the next person to the call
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
      
      // Finalize billing if there's an active call session
      if (activeCallSessionId) {
        console.log("💰 Finalizing call billing...");
        
        // Update call end time
        await sb
          .from("call_sessions")
          .update({ call_ended_at: new Date().toISOString() })
          .eq("id", activeCallSessionId);

        // Call API to finalize billing
        try {
          const billingResponse = await fetch('/api/payment/finalize-call', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              callSessionId: activeCallSessionId
            })
          });

          const billingResult = await billingResponse.json();

          if (billingResult.success) {
            // Fetch call session details for summary
            const { data: callSession } = await sb
              .from("call_sessions")
              .select("*")
              .eq("id", activeCallSessionId)
              .single();

            if (callSession) {
              setCallSummaryData({
                creatorName: queueCreatorName,
                durationMinutes: callSession.duration_minutes_billed,
                ratePerMinute: callSession.rate_per_minute,
                totalCharged: callSession.amount_charged / 100,
                callStartedAt: callSession.call_started_at,
                callEndedAt: callSession.call_ended_at
              });
              setShowCallSummary(true);
            }
          } else {
            console.error("Billing finalization failed:", billingResult.error);
            alert("There was an issue processing your payment. Please contact support.");
          }
        } catch (error) {
          console.error("Error finalizing billing:", error);
        }

        setActiveCallSessionId(null);
      }
      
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
      setQueueCreatorName(""); // Clear creator name when leaving queue
      setQueueCreatorId(""); // Clear creator ID
      setQueueRoomName(""); // Clear room name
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

  const handleOneOnOneBookingApproval = async (requestId: number, action: "approved" | "rejected") => {
    if (action === "rejected") {
      // Simple rejection
      const { error } = await sb
        .from("booking_requests")
        .update({ status: action })
        .eq("id", requestId);
      
      if (error) {
        console.error("Error rejecting booking request:", error);
        alert("Failed to reject request");
      } else {
        fetchBookingRequests();
        alert("Request rejected successfully");
      }
      return;
    }

    try {
      console.log("🎯 Approving 1:1 booking request:", requestId);
      
      // Get booking request details
      const { data: booking, error: bookingError } = await sb
        .from("booking_requests")
        .select(`
          *,
          creator_time_slots (
            slot_date,
            start_time,
            end_time
          )
        `)
        .eq("id", requestId)
        .single();

      if (bookingError || !booking) {
        throw new Error("Booking request not found");
      }

      console.log("📋 Booking details:", booking);

      // Create the 1:1 session timing
      const sessionStart = new Date(`${booking.creator_time_slots.slot_date}T${booking.creator_time_slots.start_time}`);
      const sessionEnd = new Date(`${booking.creator_time_slots.slot_date}T${booking.creator_time_slots.end_time}`);

      console.log("⏰ Session timing:", { sessionStart, sessionEnd });

      // Create Daily.co room for this 1:1 session
      const roomResult = await RoomManager.createOneOnOneRoom(
        booking.creator_id, 
        booking.fan_id, 
        requestId.toString()
      );

      if (!roomResult.success) {
        throw new Error(`Failed to create video room: ${roomResult.error}`);
      }

      console.log("🏠 Room created:", roomResult);

      // Create session record
      const sessionData = {
        booking_request_id: requestId,
        creator_id: booking.creator_id,
        fan_id: booking.fan_id,
        daily_room_name: roomResult.roomName,
        daily_room_url: roomResult.roomUrl,
        scheduled_start: sessionStart.toISOString(),
        scheduled_end: sessionEnd.toISOString(),
        status: 'scheduled'
      };
      
      console.log("📝 [Main Page] Creating session with data:", sessionData);
      
      const { data: session, error: sessionError } = await sb
        .from("one_on_one_sessions")
        .insert(sessionData)
        .select()
        .single();

      if (sessionError) {
        console.error("❌ Session creation error:", sessionError);
        // Clean up the room if session creation failed
        await RoomManager.deleteRoom(roomResult.roomName!);
        throw new Error(`Failed to create session: ${sessionError.message}`);
      }

      console.log("📅 Session created:", session);

      // Update booking request with room details
      const { error: updateError } = await sb
        .from("booking_requests")
        .update({ 
          status: 'approved',
          daily_room_name: roomResult.roomName,
          daily_room_url: roomResult.roomUrl,
          session_date: sessionStart.toISOString()
        })
        .eq("id", requestId);

      if (updateError) {
        console.error("❌ Booking update error:", updateError);
        throw updateError;
      }

      // Mark time slot as unavailable
      const { error: slotError } = await sb
        .from("creator_time_slots")
        .update({ is_available: false })
        .eq("id", booking.time_slot_id);

      if (slotError) {
        console.error("⚠️ Warning: Failed to mark slot as unavailable:", slotError);
        // Don't throw here as the main booking was successful
      }

      console.log("✅ 1:1 session approved successfully!");
      
      // Refresh data
      fetchBookingRequests();
      fetchTimeSlots();
      
      alert("1:1 session approved! Both participants will be notified and can join at the scheduled time.");
      
    } catch (error: any) {
      console.error("💥 Error approving 1:1 booking:", error);
      alert(`Failed to approve booking: ${error.message}`);
    }
  };

  // Legacy function for backward compatibility
  const handleBookingRequest = handleOneOnOneBookingApproval;

  // Enhanced 1:1 booking request function
  const requestOneOnOneBooking = async (timeSlotId: number, creatorId: string, creatorName: string) => {
    if (!userId) {
      alert("Please sign in to book a 1:1 session");
      return;
    }

    const message = prompt(`Send a message to ${creatorName} about your 1:1 session request:`);
    if (message === null) return; // User cancelled

    try {
      const { error } = await sb
        .from("booking_requests")
        .insert({
          fan_id: userId,
          creator_id: creatorId,
          time_slot_id: timeSlotId,
          request_message: message || "Looking forward to our 1:1 session!",
          booking_type: 'scheduled' // Mark as 1:1 session
        });

      if (error) throw error;
      
      alert("1:1 session request sent! The creator will review it soon.");
      
      // Refresh creator profiles to update availability
      await fetchAllCreators();
      
    } catch (error: any) {
      console.error("Error creating 1:1 booking request:", error);
      alert("Failed to send booking request");
    }
  };

  // Legacy booking function for backward compatibility
  const requestBooking = requestOneOnOneBooking;

  // Function to handle booking from enhanced profile (shows time slot selection)
  const handleBookFromProfile = (creatorId: string, creatorName: string) => {
    const creator = liveCreators.find(c => c.id === creatorId || c.creator_id === creatorId) || 
                   { id: creatorId, creator_id: creatorId, name: creatorName };
    setTimeSlotModalCreator(creator);
    setShowTimeSlotModal(true);
  };

  // Fetch user sessions for notifications
  const fetchUserSessions = async () => {
    if (!userId) return;
    
    try {
      const { data, error } = await sb
        .from('one_on_one_sessions')
        .select('*')
        .or(`creator_id.eq.${userId},fan_id.eq.${userId}`)
        .in('status', ['scheduled', 'active'])
        .order('scheduled_start', { ascending: true });
      
      if (data) {
        console.log('📅 Fetched user sessions for notifications:', data);
        setAllUserSessions(data);
      }
      if (error) {
        console.error('Error fetching user sessions:', error);
      }
    } catch (err) {
      console.error('Unexpected error fetching user sessions:', err);
    }
  };

  // Fetch user sessions when userId changes
  useEffect(() => {
    if (userId) {
      fetchUserSessions();
      
      // Set up real-time subscription for session updates
      const subscription = sb
        .channel(`user-sessions-${userId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'one_on_one_sessions',
            filter: `creator_id=eq.${userId}`
          },
          () => fetchUserSessions()
        )
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'one_on_one_sessions',
            filter: `fan_id=eq.${userId}`
          },
          () => fetchUserSessions()
        )
        .subscribe();

      return () => {
        subscription.unsubscribe();
      };
    }
  }, [userId]);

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

    console.log('🔍 Profile Update Debug:', { userId, userRole, profileForm });

    const profileData = {
      creator_id: userId,
      display_name: profileForm.displayName || name,
      description: profileForm.description || "Hey there! I'm excited to connect with you."
    };

    console.log('📝 Attempting to upsert profile data:', profileData);

    try {

      const { data, error } = await sb
        .from("creator_profiles")
        .upsert(profileData, { 
          onConflict: 'creator_id',
          ignoreDuplicates: false 
        })
        .select();

      console.log('💾 Upsert result:', { data, error });

      if (error) {
        console.error("Error updating profile:", error);
        
        // Better error handling
        if (error.code === '42P01' || error.message?.includes('relation "creator_profiles" does not exist')) {
          alert("Creator profiles table doesn't exist. Please run the SQL schema first:\n\n1. Go to Supabase Dashboard\n2. Open SQL Editor\n3. Run the simple-chat-fix.sql file");
        } else if (error.code === '23505') {
          alert("Profile already exists. Try updating instead of creating.");
        } else {
          alert(`Failed to update profile: ${error.message || 'Unknown error'}`);
        }
      } else {
        console.log('✅ Profile updated successfully:', data);
        
        // Simple fix: refresh the data
        fetchCreatorProfiles();
        fetchAllCreators();
        
        // Update the name state if display name changed
        if (profileForm.displayName && profileForm.displayName !== name) {
          setName(profileForm.displayName);
        }
        
        alert("Profile updated successfully!");
      }
    } catch (err) {
      console.error("Unexpected error updating profile:", err);
      alert(`Unexpected error: ${err instanceof Error ? err.message : 'Unknown error'}`);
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

  // Enhanced Profile Functions
  const openEnhancedProfile = async (creator: any) => {
    // Always fetch the latest profile data when opening a profile
    const creatorId = creator.id || creator.creator_id;
    if (creatorId) {
      try {
        const { data: profileData, error } = await sb
          .from("creator_profiles")
          .select("*")
          .eq("creator_id", creatorId)
          .single();

        if (!error && profileData) {
          // Update the creator object with the latest profile data
          const updatedCreator = {
            ...creator,
            profile: profileData
          };
          setSelectedCreator(updatedCreator);
        } else {
          // If no profile found, use the original creator data
          setSelectedCreator(creator);
        }
      } catch (err) {
        console.error('Error fetching latest profile data:', err);
        setSelectedCreator(creator);
      }
    } else {
      setSelectedCreator(creator);
    }
    
    setShowEnhancedProfile(true);
  };

  const closeEnhancedProfile = () => {
    setSelectedCreator(null);
    setShowEnhancedProfile(false);
  };

  // Function to refresh profile data after updates
  const refreshCreatorProfile = async (creatorId: string) => {
    try {
      const { data: profileData, error } = await sb
        .from("creator_profiles")
        .select("*")
        .eq("creator_id", creatorId)
        .single();

      if (!error && profileData) {
        // Update the selected creator if it's the same one
        if (selectedCreator && (selectedCreator.id === creatorId || selectedCreator.creator_id === creatorId)) {
          const updatedCreator = {
            ...selectedCreator,
            profile: profileData
          };
          setSelectedCreator(updatedCreator);
        }

        // Also refresh the live creators list
        await fetchAllCreators();
      }
    } catch (err) {
      console.error('Error refreshing profile data:', err);
    }
  };


  const handleEnhancedProfileSave = async (profileData: any) => {
    if (!userId || userRole !== "creator") return;

    try {
      console.log('🔍 Enhanced Profile Save:', profileData);

      // Update creator profile
      const { data: profileResult, error: profileError } = await sb
        .from("creator_profiles")
        .upsert({
          creator_id: userId,
          display_name: profileData.displayName,
          bio: profileData.bio,
          location: profileData.location,
          website_url: profileData.websiteUrl,
          social_links: profileData.socialLinks,
          tags: profileData.tags,
          avatar_url: profileData.avatarUrl,
          banner_url: profileData.bannerUrl,
          updated_at: new Date().toISOString()
        }, { 
          onConflict: 'creator_id',
          ignoreDuplicates: false 
        })
        .select();

      if (profileError) {
        console.error("Error updating profile:", profileError);
        throw new Error(profileError.message);
      }

      // Create subscription bundles if any
      if (profileData.bundles && profileData.bundles.length > 0) {
        // First, deactivate existing bundles
        await sb
          .from("subscription_bundles")
          .update({ is_active: false })
          .eq('creator_id', userId);

        // Then create new bundles
        const bundleData = profileData.bundles.map((bundle: any) => ({
          creator_id: userId,
          title: bundle.title,
          description: bundle.description,
          price: bundle.price,
          duration_days: bundle.duration_days,
          features: bundle.features.filter((f: string) => f.trim()),
          max_subscribers: bundle.max_subscribers,
          is_active: true
        }));

        const { error: bundleError } = await sb
          .from("subscription_bundles")
          .insert(bundleData);

        if (bundleError) {
          console.error("Error creating bundles:", bundleError);
          // Don't throw here, profile was saved successfully
        }
      }

      // Refresh data
      await fetchCreatorProfiles();
      await fetchAllCreators();
      
      // Update local state
      if (profileData.displayName && profileData.displayName !== name) {
        setName(profileData.displayName);
      }

      alert("Profile updated successfully!");

    } catch (error) {
      console.error("Error saving enhanced profile:", error);
      alert(`Failed to save profile: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleFollow = async (creatorId: string) => {
    if (!userId) return;

    try {
      const { error } = await sb
        .from("creator_followers")
        .insert({
          creator_id: creatorId,
          follower_id: userId
        });

      if (error) {
        console.error("Error following creator:", error);
        alert("Failed to follow creator");
      } else {
        alert("Successfully followed creator!");
        // Refresh creator data
        await fetchAllCreators();
      }
    } catch (error) {
      console.error("Error following creator:", error);
    }
  };

  const handleSubscribe = async (bundleId: string) => {
    if (!userId) return;

    try {
      // Get bundle details
      const { data: bundle, error: bundleError } = await sb
        .from("subscription_bundles")
        .select("*")
        .eq('id', bundleId)
        .single();

      if (bundleError || !bundle) {
        alert("Bundle not found");
        return;
      }

      // Calculate expiration date
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + bundle.duration_days);

      const { error } = await sb
        .from("user_subscriptions")
        .insert({
          user_id: userId,
          creator_id: bundle.creator_id,
          bundle_id: bundleId,
          status: 'active',
          expires_at: expiresAt.toISOString()
        });

      if (error) {
        console.error("Error subscribing:", error);
        alert("Failed to subscribe. You may already be subscribed to this creator.");
      } else {
        alert(`Successfully subscribed to ${bundle.title}!`);
      }
    } catch (error) {
      console.error("Error subscribing:", error);
    }
  };

  // All old inline styles have been replaced with modern components

  // Show landing page for non-authenticated users
  if (showLandingPage && !user) {
    return (
      <LandingPage 
        onGetStarted={() => setShowLandingPage(false)}
      />
    );
  }

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-mesh relative overflow-hidden">
        <div className="gradient-orb w-[450px] h-[450px] bg-purple-400 top-0 left-0" />
        <div className="gradient-orb w-[400px] h-[400px] bg-pink-400 bottom-0 right-0" />
        <div className="text-center relative z-10">
          <div className="w-28 h-28 glass-card rounded-3xl flex items-center justify-center mx-auto mb-4 animate-pulse shadow-2xl shadow-purple-300/60">
            <span className="text-gradient font-bold text-4xl">F</span>
          </div>
          <div className="text-3xl font-medium text-gray-900">Loading...</div>
          <div className="text-sm text-gray-600 mt-2">Setting up your experience</div>
        </div>
      </div>
    );
  }

  // Auth form
  if (!user) {
    return (
      <div className="relative">
        {authError && (
          <div className="fixed top-0 inset-x-0 z-50 flex justify-center px-4 pt-6">
            <div className="glass-card rounded-2xl border-red-400/50 text-red-700 text-sm px-4 py-3 shadow-xl shadow-red-200/50 font-medium">
              {authError}
            </div>
          </div>
        )}
        <AuthForm
          isLogin={isLogin}
          loading={loading}
          onSubmit={handleAuth}
          onToggleMode={() => setIsLogin(!isLogin)}
        />
      </div>
    );
  }

  // Queue waiting room - show when fan is in queue but not active
  console.log('🔍 Queue Debug:', { role, queuePosition, isActive, queueCreatorName });
  if (role === "fan" && queuePosition >= 0 && !isActive && queueCreatorName) {
    console.log('✅ Showing QueueWaitingRoom');
    return (
      <QueueWaitingRoom
        user={user}
        queuePosition={queuePosition}
        creatorName={queueCreatorName}
        creatorId={queueCreatorId}
        roomName={queueRoomName}
        onLeave={leaveFan}
        onSignOut={() => sb.auth.signOut()}
      />
    );
  }

  // Active session UI - with stabilization to prevent UI flicker
  if (isActive) {
    return (
      <div className="min-h-screen bg-gray-900">
        {/* Header */}
        <div className="bg-gray-800 border-b border-gray-700">
          <Container>
            <div className="flex items-center justify-between py-4">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-sm">F</span>
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    {role === "host" ? (
                      <>
                        <Badge variant="danger" className="animate-pulse">
                          <div className="w-2 h-2 bg-red-500 rounded-full mr-1"></div>
                          LIVE
                        </Badge>
                        <span className="text-white font-medium">{name}</span>
                      </>
                    ) : (
                      <>
                        <Badge variant="success">
                          <Video className="w-3 h-3 mr-1" />
                          In Session
                        </Badge>
                        <span className="text-white font-medium">Your turn!</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                {role === "host" && (
                  <>
                    <Button 
                      onClick={nextFan} 
                      disabled={isTransitioning}
                      variant="primary"
                      size="sm"
                      isLoading={isTransitioning}
                    >
                      {isTransitioning ? "Transitioning..." : `Next Fan (${queueCount})`}
                    </Button>
                    <Button 
                      onClick={endLiveSession} 
                      variant="danger" 
                      size="sm"
                    >
                      End Live Session
                    </Button>
                  </>
                )}
                {role === "fan" && (
                  <Button onClick={leaveFan} variant="danger" size="sm">
                    Leave Session
                  </Button>
                )}
                <Button onClick={() => sb.auth.signOut()} variant="ghost" size="sm" className="text-gray-300 hover:text-white">
                  Sign Out
                </Button>
              </div>
            </div>
          </Container>
        </div>

        {/* Video Container */}
        <div className="relative h-[calc(100vh-80px)]">
          {currentRoomUrl ? (
            <iframe 
              src={currentRoomUrl} 
              allow="camera; microphone" 
              className="w-full h-full border-0"
              onLoad={() => console.log("🎬 Iframe loaded successfully with URL:", currentRoomUrl)}
              onError={() => console.error("❌ Iframe failed to load URL:", currentRoomUrl)} 
            />
          ) : (
            <div className="flex items-center justify-center h-full bg-gray-800">
              <Card className="max-w-md mx-auto">
                <CardContent className="text-center p-8">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Video className="w-8 h-8 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Setting up your session...</h3>
                  <p className="text-gray-600">Please wait while we prepare your video call.</p>
                  <div className="mt-4">
                    <div className="spinner mx-auto"></div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Explore creators view
  if (viewMode === "explore") {
    return (
      <div className="min-h-screen bg-gradient-mesh relative overflow-hidden">
        {/* Floating Gradient Orbs - Lighter */}
        <div className="gradient-orb w-[500px] h-[500px] bg-purple-400 top-0 right-0" />
        <div className="gradient-orb w-[400px] h-[400px] bg-pink-400 bottom-0 left-0" />
        <div className="gradient-orb w-[300px] h-[300px] bg-cyan-400 top-1/3 left-1/3" />
        
        <div className="relative z-10">
          <Header 
            user={user} 
            onSignOut={() => sb.auth.signOut()} 
            showSearch={true}
            onSearch={(query) => {
              // TODO: Implement search functionality
              console.log("Search:", query);
            }}
          />
          
          <Container className="py-8">
            {/* Back Button */}
            <div className="mb-6">
              <Button 
                onClick={() => setViewMode("main")} 
                className="mb-4 glass-button text-gray-800 hover:text-gray-900 border-purple-400/30 font-medium"
              >
                ← Back to Dashboard
              </Button>
            </div>

            {/* Header */}
            <div className="mb-8">
              <h1 className="text-5xl font-bold text-gray-900 mb-2">Explore <span className="text-gradient">Creators</span></h1>
              <p className="text-gray-700 text-lg">Connect with talented creators and book personalized sessions</p>
            </div>

            {/* Filters */}
            <div className="mb-8 flex flex-wrap gap-3">
              <Button className="glass-card text-gray-900 border-purple-400/40 bg-purple-100/50 font-semibold" size="sm">All Creators</Button>
              <Button className="glass-button text-gray-700 border-purple-300/30 font-medium" size="sm">Live Now</Button>
              <Button className="glass-button text-gray-700 border-purple-300/30 font-medium" size="sm">Available Today</Button>
              <Button className="glass-button text-gray-700 border-purple-300/30 font-medium" size="sm">Highly Rated</Button>
            </div>

          {/* Creators Grid */}
          {liveCreators.length === 0 ? (
            <div className="glass-card rounded-3xl p-12 text-center border-purple-400/30 shadow-xl shadow-purple-200/40">
              <Users className="w-16 h-16 text-purple-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No creators available right now</h3>
              <p className="text-gray-600">Check back later!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {liveCreators.map((creator) => (
                <div 
                  key={creator.id || creator.creator_id} 
                  className="glass-card glass-card-shimmer rounded-3xl p-6 smooth-hover hover:scale-105 border-purple-400/30 hover:border-purple-500/60 cursor-pointer group shadow-xl shadow-purple-200/40 hover:shadow-2xl hover:shadow-purple-300/60"
                  onClick={() => openEnhancedProfile(creator)}
                >
                  <div className="flex items-center space-x-3 mb-4 relative z-10">
                    <div className="w-14 h-14 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center shadow-lg shadow-purple-500/50 group-hover:shadow-purple-500/70">
                      <span className="text-white font-bold text-xl">
                        {creator.name?.charAt(0) || 'C'}
                      </span>
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900">{creator.name}</h3>
                      {creator.isLive && (
                        <div className="inline-flex items-center gap-1 px-2 py-1 rounded-full glass-card border-red-400/50 bg-red-100/50 animate-pulse">
                          <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                          <span className="text-xs text-red-600 font-semibold">LIVE</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <p className="text-gray-600 text-sm mb-4 line-clamp-2 relative z-10">
                    {creator.profile?.description || creator.profile?.bio || "Excited to connect with you!"}
                  </p>

                  {/* Pricing Badge */}
                  <div className="glass-card-light rounded-xl p-3 mb-4 border-green-300/30 relative z-10">
                    <div className="flex items-center justify-center space-x-2">
                      <DollarSign className="w-4 h-4 text-green-600" />
                      <span className="text-lg font-bold text-gradient-purple">
                        ${creator.profile?.live_rate_per_minute?.toFixed(2) || '5.00'}
                      </span>
                      <span className="text-sm text-gray-600">/ minute</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-sm mb-4 relative z-10">
                    <div className="flex items-center space-x-1 text-gray-800">
                      <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                      <span className="font-semibold">5.0</span>
                    </div>
                    {creator.availableSlots && creator.availableSlots.length > 0 && (
                      <div className="flex items-center space-x-1 text-gray-600">
                        <Clock className="w-4 h-4" />
                        <span>{creator.availableSlots.length} slots</span>
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2 relative z-10">
                    {creator.isLive && (
                      <Button
                        onClick={(e) => {
                          e.stopPropagation();
                          joinCreatorQueue(creator.creator_id || creator.id, creator.name);
                        }}
                        className="flex-1 bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-600 hover:to-pink-600 border-0 text-white shadow-lg shadow-red-500/50"
                        size="sm"
                      >
                        Join Live
                      </Button>
                    )}
                    <Button
                      onClick={(e) => {
                        e.stopPropagation();
                        openEnhancedProfile(creator);
                      }}
                      className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 border-0 shadow-lg shadow-purple-500/50"
                      size="sm"
                    >
                      View Profile
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
          </Container>
        </div>
        
        {/* Enhanced Profile Modal */}
        {showEnhancedProfile && selectedCreator && (
          <EnhancedCreatorProfile 
            creator={selectedCreator}
            isOwner={selectedCreator.id === userId}
            userId={userId}
            onClose={closeEnhancedProfile}
            onFollow={handleFollow}
            onSubscribe={handleSubscribe}
            onJoinLive={(creatorId) => joinCreatorQueue(creatorId, selectedCreator.name)}
            onBookSession={(creatorId) => handleBookFromProfile(creatorId, selectedCreator.name)}
          />
        )}

      </div>
    );
  }

  // Main dashboard
  return (
    <div className="min-h-screen bg-gradient-mesh relative overflow-hidden">
      {/* Floating Gradient Orbs - Lighter */}
      <div className="gradient-orb w-[500px] h-[500px] bg-purple-400 top-0 left-0" />
      <div className="gradient-orb w-[400px] h-[400px] bg-pink-400 bottom-1/4 right-0" />
      <div className="gradient-orb w-[350px] h-[350px] bg-cyan-400 top-1/3 right-1/3" />
      
      <div className="relative z-10">
        {/* Success Message */}
        {showSuccessMessage && (
          <div className="fixed top-4 right-4 z-50 max-w-md">
            <div className="glass-card rounded-2xl p-4 border-green-400/40 shadow-xl shadow-green-200/50">
              <div className="flex items-start">
                <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 mr-3 flex-shrink-0" />
                <div className="flex-1">
                  <h3 className="text-sm font-medium text-gray-900">Profile Updated Successfully!</h3>
                  <p className="text-sm text-gray-600 mt-1">
                    Your creator profile has been saved and is now live.
                  </p>
                </div>
                <button
                  onClick={() => setShowSuccessMessage(false)}
                  className="ml-3 text-gray-500 hover:text-gray-900 smooth-transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        <Header 
          user={user} 
          onSignOut={() => sb.auth.signOut()} 
          showSearch={false}
        />
        
        <Container className="py-12">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <div className="w-28 h-28 glass-card rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-2xl shadow-purple-300/60">
            <span className="text-gradient font-bold text-5xl">F</span>
          </div>
          <h1 className="text-6xl font-bold mb-4">
            <span className="text-gray-900">Welcome to </span>
            <span className="text-gradient">Friendsly</span>
            <span className="text-gray-900">, {name}!</span>
          </h1>
          <p className="text-xl text-gray-700 max-w-2xl mx-auto">
            {userRole === "creator" 
              ? "Share your expertise and connect with fans through personalized sessions"
              : "Discover amazing creators and book personalized sessions"
            }
          </p>
        </div>

        {/* Creator Dashboard */}
        {userRole === "creator" && (
          <div className="max-w-4xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              {/* Go Live Card */}
              <div className="glass-card glass-card-shimmer rounded-3xl p-8 text-center smooth-hover hover:scale-105 border-red-400/30 hover:border-red-500/60 group cursor-pointer shadow-xl shadow-red-200/40 hover:shadow-2xl hover:shadow-red-300/60">
                <div className="w-20 h-20 bg-gradient-to-br from-red-500 to-pink-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-red-500/50 group-hover:shadow-red-500/70 relative z-10">
                  <Video className="w-10 h-10 text-white" />
                </div>
                <h3 className="text-2xl font-semibold text-gray-900 mb-2 relative z-10">Go Live</h3>
                <p className="text-gray-600 text-sm mb-6 relative z-10">Start a live session and connect with your fans instantly</p>
                <Button 
                  onClick={goLive} 
                  className="w-full bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-600 hover:to-pink-600 border-0 shadow-lg shadow-red-500/50 smooth-hover transform hover:scale-105 relative z-10"
                >
                  🔴 Start Live Session
                </Button>
              </div>

              {/* Profile Management Card */}
              <div className="glass-card glass-card-shimmer rounded-3xl p-8 text-center smooth-hover hover:scale-105 border-purple-400/30 hover:border-purple-500/60 group shadow-xl shadow-purple-200/40 hover:shadow-2xl hover:shadow-purple-300/60">
                <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-purple-500/50 group-hover:shadow-purple-500/70 relative z-10">
                  <Users className="w-10 h-10 text-white" />
                </div>
                <h3 className="text-2xl font-semibold text-gray-900 mb-2 relative z-10">Manage Profile</h3>
                <p className="text-gray-600 text-sm mb-6 relative z-10">Setup or view your creator profile and subscriptions</p>
                <div className="space-y-2 relative z-10">
                  <Button 
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      console.log('🔥 Navigating to profile setup...');
                      router.push('/profile-setup');
                    }}
                    className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 border-0 shadow-lg shadow-purple-500/50"
                    size="sm"
                  >
                    ✨ Setup Profile
                  </Button>
                  <Button 
                    onClick={async () => {
                      // Load current user's profile data
                      const { data: profileData } = await sb
                        .from("creator_profiles")
                        .select("*")
                        .eq("creator_id", userId)
                        .single();
                      
                      const creatorData = {
                        id: userId,
                        creator_id: userId,
                        name: name,
                        profile: profileData || {
                          display_name: name,
                          bio: "Hey there! I'm excited to connect with you.",
                          avatar_url: null
                        }
                      };
                      
                      setSelectedCreator(creatorData);
                      setShowEnhancedProfile(true);
                    }}
                    className="w-full glass-button text-purple-700 hover:text-purple-900 border-purple-400/30 font-medium"
                    size="sm"
                  >
                    👁️ View My Profile
                  </Button>
                </div>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="glass-card glass-card-shimmer rounded-3xl p-8 border-purple-400/30 shadow-xl shadow-purple-200/40">
              <div className="flex items-center justify-between mb-6 relative z-10">
                <h2 className="text-3xl font-bold text-gray-900">Your Stats</h2>
                <Button
                  onClick={() => setShowCallHistory(true)}
                  className="glass-button text-purple-700 border-purple-400/30 font-medium"
                  size="sm"
                >
                  View Call History
                </Button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center glass-card-light rounded-2xl p-6 border-cyan-400/30 shadow-lg shadow-cyan-200/30 relative z-10">
                  <div className="text-5xl font-bold text-gradient-purple mb-1">{timeSlots.length}</div>
                  <div className="text-sm text-gray-600 font-medium">Available Slots</div>
                </div>
                <div className="text-center glass-card-light rounded-2xl p-6 border-green-400/30 shadow-lg shadow-green-200/30 relative z-10">
                  <div className="text-5xl font-bold text-gradient-purple mb-1">{bookingRequests.length}</div>
                  <div className="text-sm text-gray-600 font-medium">Booking Requests</div>
                </div>
                <div className="text-center glass-card-light rounded-2xl p-6 border-purple-400/30 shadow-lg shadow-purple-200/30 relative z-10">
                  <div className="text-5xl font-bold text-gradient-purple mb-1">5.0</div>
                  <div className="text-sm text-gray-600 font-medium">Average Rating</div>
                </div>
              </div>
            </div>

            {/* Upcoming 1:1 Sessions */}
            <div className="mt-8">
              <UpcomingSessions 
                userId={userId} 
                userRole={userRole as 'creator' | 'fan'}
                onRefresh={() => {
                  fetchTimeSlots();
                  fetchBookingRequests();
                  fetchAllCreators();
                }}
              />
            </div>
          </div>
        )}

        {/* Fan Dashboard - SIMPLIFIED SINGLE BUTTON */}
        {userRole === "fan" && (
          <div className="max-w-2xl mx-auto">
            {/* Single Button Instead of Two */}
            <div className="glass-card glass-card-shimmer rounded-3xl p-12 text-center smooth-hover hover:scale-105 border-purple-400/30 hover:border-purple-500/60 group mb-8 cursor-pointer shadow-2xl shadow-purple-200/50">
              <div className="w-32 h-32 bg-gradient-to-br from-purple-500 to-pink-500 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-purple-500/50 group-hover:shadow-purple-500/70 relative z-10">
                <Users className="w-16 h-16 text-white" />
              </div>
              <h3 className="text-4xl font-semibold text-gray-900 mb-4 relative z-10">Browse <span className="text-gradient">Creators</span> & Join Queue</h3>
              <p className="text-gray-700 mb-8 text-lg relative z-10">
                Find creators and join their live sessions or book appointments
              </p>
              <Button 
                onClick={() => {
                  fetchAllCreators();
                  setViewMode("explore");
                }} 
                size="lg"
                className="w-full max-w-md mx-auto text-lg py-6 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 border-0 shadow-xl shadow-purple-500/50 smooth-hover transform hover:scale-105 relative z-10"
              >
                🎯 Browse Creators
              </Button>
            </div>

            {/* Queue Status */}
            {role === "fan" && queuePosition >= 0 && (
              <div className="glass-card glass-card-shimmer rounded-3xl p-8 text-center border-yellow-400/40 shadow-xl shadow-yellow-200/50 max-w-md mx-auto">
                <div className="w-20 h-20 bg-gradient-to-br from-yellow-500 to-orange-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-yellow-500/50 relative z-10">
                  <Clock className="w-10 h-10 text-white" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2 relative z-10">You&apos;re in the queue!</h3>
                <p className="text-gray-700 relative z-10">
                  <span className="font-bold text-5xl text-gradient-purple">{queuePosition}</span> 
                  <span className="text-gray-600 ml-2">people ahead of you</span>
                </p>
              </div>
            )}

            {/* Call History Button for Fans */}
            <div className="mt-6 text-center">
              <Button
                onClick={() => setShowCallHistory(true)}
                className="glass-button text-purple-700 border-purple-400/30 font-medium"
                size="sm"
              >
                📊 View Call History
              </Button>
            </div>

            {/* Upcoming 1:1 Sessions for Fans */}
            <div className="mt-8">
              <UpcomingSessions 
                userId={userId} 
                userRole={userRole as 'creator' | 'fan'}
                onRefresh={() => {
                  fetchAllCreators();
                }}
              />
            </div>
          </div>
        )}

        {/* Enhanced Profile Modal for Creator Dashboard */}
        {showEnhancedProfile && selectedCreator && (
          <EnhancedCreatorProfile 
            creator={selectedCreator}
            isOwner={selectedCreator.id === userId}
            userId={userId}
            onClose={closeEnhancedProfile}
            onFollow={handleFollow}
            onSubscribe={handleSubscribe}
            onJoinLive={(creatorId) => joinCreatorQueue(creatorId, selectedCreator.name)}
            onBookSession={(creatorId) => handleBookFromProfile(creatorId, selectedCreator.name)}
          />
        )}

        {/* Session Notification Modal */}
        {activeNotification && (
          <SessionNotification
            session={activeNotification}
            userRole={userRole as 'creator' | 'fan'}
            onJoin={handleJoin}
            onDismiss={handleDismiss}
          />
        )}

        {/* Payment Setup Modal */}
        {showPaymentSetup && (
          <PaymentSetupModal
            userId={userId}
            userEmail={user?.email || ''}
            userName={name}
            onSuccess={() => {
              setShowPaymentSetup(false);
              // After adding payment, show cost confirmation
              if (pendingJoinCreator) {
                setShowCallCostConfirmation(true);
              }
            }}
            onClose={() => {
              setShowPaymentSetup(false);
              setPendingJoinCreator(null);
            }}
          />
        )}

        {/* Call Cost Confirmation Modal */}
        {showCallCostConfirmation && pendingJoinCreator && (
          <CallCostConfirmation
            creatorName={pendingJoinCreator.name}
            ratePerMinute={pendingJoinCreator.rate}
            estimatedMaxMinutes={30}
            sessionType="live"
            onConfirm={completeQueueJoin}
            onCancel={() => {
              setShowCallCostConfirmation(false);
              setPendingJoinCreator(null);
            }}
          />
        )}

        {/* Call Summary Modal */}
        {showCallSummary && callSummaryData && (
          <CallSummary
            creatorName={callSummaryData.creatorName}
            durationMinutes={callSummaryData.durationMinutes}
            ratePerMinute={callSummaryData.ratePerMinute}
            totalCharged={callSummaryData.totalCharged}
            callStartedAt={callSummaryData.callStartedAt}
            callEndedAt={callSummaryData.callEndedAt}
            onClose={() => {
              setShowCallSummary(false);
              setCallSummaryData(null);
            }}
            onViewHistory={() => {
              setShowCallSummary(false);
              setCallSummaryData(null);
              setShowCallHistory(true);
            }}
          />
        )}

        {/* Call History Modal */}
        {showCallHistory && (
          <CallHistory
            userId={userId}
            userRole={userRole as 'creator' | 'fan'}
            onClose={() => setShowCallHistory(false)}
          />
        )}
        </Container>
      </div>
    </div>
  );
}