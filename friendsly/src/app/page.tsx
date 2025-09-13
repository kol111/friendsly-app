"use client";
import React, { useState, useEffect } from "react";
import { sb } from "./supabase";

// Daily.co API configuration
const DAILY_API_KEY = "f65dcab9985410079fa0eac8f62e23234422ea56e726c88a891cef11032ac9c4";

// Simple Daily room creation
const createDailyRoom = async (creatorId: string) => {
  const timestamp = Date.now().toString().slice(-8);
  const shortId = creatorId.slice(0, 8);
  const roomName = `friendsly_${shortId}_${timestamp}`;
  
  try {
    const response = await fetch("https://api.daily.co/v1/rooms", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${DAILY_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: roomName,
        privacy: "public",
        properties: { max_participants: 2, enable_recording: false, enable_screenshare: false }
      }),
    });

    if (!response.ok) throw new Error(`Daily API error: ${response.status}`);
    
    const data = await response.json();
    return { success: true, url: data.url, roomName: data.name };
  } catch (error) {
    console.error("Error creating Daily room:", error);
    return { 
      success: false, 
      url: "https://beancan.daily.co/iQjfQ32MxYYT2rOsmZ0v", 
      roomName: "fallback_room" 
    };
  }
};

export default function Page() {
  // Consolidated Auth State
  const [user, setUser] = useState<any>(null);
  const [userRole, setUserRole] = useState<"creator" | "fan" | "">("");
  const [loading, setLoading] = useState(true);
  
  // Consolidated App State
  const [viewMode, setViewMode] = useState<"main" | "explore">("main");
  const [role, setRole] = useState<"host" | "fan" | "">("");
  const [isActive, setIsActive] = useState(false);
  const [currentRoomUrl, setCurrentRoomUrl] = useState("");
  const [currentRoomName, setCurrentRoomName] = useState("");
  const [creators, setCreators] = useState<any[]>([]);
  const [queueCount, setQueueCount] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  
  // Auth Form State (consolidated)
  const [authForm, setAuthForm] = useState({
    email: "", password: "", displayName: "", 
    selectedRole: "fan" as "creator" | "fan", 
    isLogin: true
  });

  // Initialize auth
  useEffect(() => {
    const initAuth = async () => {
      const { data: { session } } = await sb.auth.getSession();
      if (session?.user) {
        setUser(session.user);
        setUserRole(session.user.user_metadata?.role || "fan");
      }
      setLoading(false);
    };

    initAuth();

    const { data: { subscription } } = sb.auth.onAuthStateChange((event, session) => {
      if (session?.user) {
        setUser(session.user);
        setUserRole(session.user.user_metadata?.role || "fan");
      } else {
        setUser(null);
        setUserRole("");
        setRole("");
        setCurrentRoomUrl("");
        setCurrentRoomName("");
        setIsActive(false);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Real-time queue updates for fans
  useEffect(() => {
    if (!user?.id || userRole !== "fan") return;

    const subscription = sb
      .channel('queue-changes')
      .on('postgres_changes', {
        event: '*', schema: 'public', table: 'queue',
        filter: `user_id=eq.${user.id}`
      }, async (payload) => {
        console.log('Queue change received:', payload);
        if (payload.eventType === 'UPDATE') {
          const newStatus = payload.new.status;
          if (newStatus === 'active') {
            console.log('User promoted to active - setting room URL');
            
            // Get creator's room when promoted to active
            const { data: creatorData } = await sb
              .from("queue")
              .select("room_name, room_url")
              .eq("creator_id", payload.new.creator_id)
              .eq("status", "host")
              .order("enq_at", { ascending: false })
              .limit(1);
            
            if (creatorData?.[0]?.room_url) {
              console.log('Setting room URL for active fan:', creatorData[0].room_url);
              setCurrentRoomUrl(creatorData[0].room_url);
              setCurrentRoomName(creatorData[0].room_name);
            }
            setIsActive(true);
            setRole("fan");
          } else if (newStatus === 'done') {
            console.log('Fan kicked out - clearing all call state');
            setIsActive(false);
            setRole("");
            setCurrentRoomUrl("");
            setCurrentRoomName("");
          }
        } else if (payload.eventType === 'DELETE') {
          console.log('User deleted from queue - clearing all state');
          setIsActive(false);
          setRole("");
          setCurrentRoomUrl("");
          setCurrentRoomName("");
        }
      })
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [user?.id, userRole]);

  // Queue count tracking for creators
  useEffect(() => {
    if (userRole === "creator" && user?.id) {
      const updateQueueCount = async () => {
        const { data } = await sb
          .from("queue")
          .select("*")
          .eq("creator_id", user.id)
          .eq("status", "queued");
        
        setQueueCount(data?.length || 0);
      };

      updateQueueCount();
      
      // Update every 5 seconds
      const interval = setInterval(updateQueueCount, 5000);
      return () => clearInterval(interval);
    }
  }, [userRole, user?.id]);

  // Auth functions
  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (authForm.isLogin) {
        const { error } = await sb.auth.signInWithPassword({
          email: authForm.email,
          password: authForm.password,
        });
        if (error) throw error;
      } else {
        const { error } = await sb.auth.signUp({
          email: authForm.email,
          password: authForm.password,
          options: {
            data: { name: authForm.displayName, role: authForm.selectedRole }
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

  // Go live function - preserves multi-creator functionality
  const goLive = async () => {
    if (userRole !== "creator") {
      alert("Only creators can go live!");
      return;
    }
    
    try {
      console.log("Going live with Daily.co integration");
      
      // Auto-create profile if it doesn't exist
      const creatorName = user.user_metadata?.name || "Creator";
      await sb.from("creator_profiles").upsert({
        creator_id: user.id,
        display_name: creatorName,
        description: "Hey there! I'm excited to connect with you."
      });
      
      // Clean up any existing "host" entries for this creator
      const { data: existingLive } = await sb
        .from("queue")
        .select("*")
        .eq("user_id", user.id)
        .eq("status", "host");
      
      if (existingLive && existingLive.length > 0) {
        await sb
          .from("queue")
          .delete()
          .eq("user_id", user.id)
          .eq("status", "host");
      }
      
      // Create unique Daily.co room for this creator
      const roomResult = await createDailyRoom(user.id);
      
      if (roomResult.success) {
        setCurrentRoomUrl(roomResult.url);
        setCurrentRoomName(roomResult.roomName);
        console.log("Created Daily.co room:", roomResult.url);
      } else {
        setCurrentRoomUrl(roomResult.url);
        setCurrentRoomName(roomResult.roomName || "fallback");
        console.log("Using fallback room");
      }
      
      // Mark creator as live in the queue system
      await sb.from("queue").insert({
        user_id: user.id,
        name: (user.user_metadata?.name || "Creator") + " (LIVE)",
        status: "host",
        creator_id: user.id,
        room_name: roomResult.roomName,
        room_url: roomResult.url,
        room: roomResult.roomName
      });
      
      setRole("host");
      setIsActive(true);
      
      console.log("Creator is now live with room:", roomResult.url);
    } catch (error) {
      console.error("Error going live:", error);
      alert("Failed to go live. Please try again.");
    }
  };

  // Join specific creator's queue - preserves multi-queue functionality
  const joinCreatorQueue = async (creatorId: string, creatorName: string) => {
    if (userRole !== "fan") {
      alert("Only fans can join queues!");
      return;
    }
    
    try {
      console.log(`Attempting to join ${creatorName}'s queue (${creatorId})`);
      
      // Check if user is already in any queue
      const { data: existingQueue } = await sb
        .from("queue")
        .select("*")
        .eq("user_id", user.id)
        .in("status", ["queued", "active"]);
      
      if (existingQueue && existingQueue.length > 0) {
        // Remove from previous queues
        await sb
          .from("queue")
          .update({ status: "done" })
          .eq("user_id", user.id)
          .in("status", ["queued", "active"]);
      }
      
      // Get the creator's room info
      const { data: creatorRooms } = await sb
        .from("queue")
        .select("room_name, room_url, room")
        .eq("creator_id", creatorId)
        .eq("status", "host")
        .order("enq_at", { ascending: false })
        .limit(1);
      
      const creatorRoom = creatorRooms?.[0];
      if (!creatorRoom) {
        alert(`${creatorName} is not currently live. Please try again later.`);
        return;
      }
      
      console.log("Found creator room:", creatorRoom);
      
      // Insert into queue
      const { error: insertError } = await sb.from("queue").insert({
        user_id: user.id,
        name: user.user_metadata?.name || "Fan",
        status: "queued",
        creator_id: creatorId,
        room_name: creatorRoom.room_name || "",
        room_url: creatorRoom.room_url || "",
        room: creatorRoom.room || creatorRoom.room_name || ""
      });
      
      if (!insertError) {
        console.log(`Successfully joined ${creatorName}'s queue`);
        setRole("fan");
        setViewMode("main");
        alert(`Joined ${creatorName}'s queue! You'll be connected when it's your turn.`);
      } else {
        console.error("Failed to join queue:", insertError);
        alert(`Failed to join queue: ${insertError.message}`);
      }
    } catch (error) {
      console.error("Unexpected error joining queue:", error);
      alert("An unexpected error occurred. Please try again.");
    }
  };

  // Next fan function - preserves multi-creator queue isolation
  const nextFan = async () => {
    if (isTransitioning) return;
    setIsTransitioning(true);
    
    try {
      console.log("nextFan called - Starting transition process");
      
      // Get queued users FOR THIS CREATOR AND ROOM
      const { data: queuedUsers } = await sb
        .from("queue")
        .select("*")
        .eq("status", "queued")
        .eq("creator_id", user.id)
        .eq("room", currentRoomName)
        .order("enq_at", { ascending: true });
      
      console.log("Queued users for this creator:", queuedUsers);
      
      if (!queuedUsers || queuedUsers.length === 0) {
        alert("No one else in queue!");
        return;
      }
      
      // Get current active user FOR THIS CREATOR AND ROOM
      const { data: activeUsers } = await sb.from("queue")
        .select("user_id, name")
        .eq("status", "active")
        .eq("creator_id", user.id)
        .eq("room", currentRoomName);
      
      const currentActive = activeUsers && activeUsers.length > 0 ? activeUsers[0] : null;
      console.log("Current active user to remove:", currentActive);
      
      if (currentActive) {
        console.log(`Ending call for ${currentActive.name} - marking as done`);
        
        const { error: releaseError } = await sb
          .from("queue")
          .update({ status: "done" })
          .eq("user_id", currentActive.user_id);
        
        if (releaseError) {
          console.error("Error removing current user from call:", releaseError);
          alert("Failed to end current call. Please try again.");
          return;
        }
        
        console.log(`${currentActive.name} marked as done`);
      }
      
      // Promote next user immediately
      const nextUser = queuedUsers[0];
      console.log(`Admitting ${nextUser.name} to the call`);
      
      const { data: promoted, error: promoteError } = await sb
        .from("queue")
        .update({ status: "active" })
        .eq("id", nextUser.id)
        .select();
      
      if (promoteError || !promoted || promoted.length === 0) {
        console.error("Failed to admit next user to call:", promoteError);
        alert("Failed to admit next user. Please try again.");
      } else {
        console.log(`Successfully transitioned call to ${nextUser.name}`);
      }
    } finally {
      setIsTransitioning(false);
    }
  };

  // Leave function for fans
  const leaveFan = async () => {
    if (user?.id && role === "fan") {
      console.log("Fan leaving - updating status to done");
      
      await sb
        .from("queue")
        .update({ status: "done" })
        .eq("user_id", user.id);
      
      setIsActive(false);
      setRole("");
      setCurrentRoomUrl("");
      setCurrentRoomName("");
    }
  };

  // Fetch creators - FIXED to show live creators even without profiles
  const fetchCreators = async () => {
    console.log("Fetching all creators");
    
    // Get live status FIRST (creators who pressed "Go Live")
    const { data: liveStatus } = await sb
      .from("queue")
      .select("creator_id, name, id, enq_at")
      .eq("status", "host")
      .order("enq_at", { ascending: false });

    // Get creator profiles
    const { data: profiles } = await sb
      .from("creator_profiles")
      .select("*");

    // Combine live creators and profile creators
    const allCreatorIds = new Set([
      ...(liveStatus?.map(live => live.creator_id) || []),
      ...(profiles?.map(profile => profile.creator_id) || [])
    ]);

    // Build creator list from ALL creators (live + profiles)
    const creatorsWithStatus = Array.from(allCreatorIds).map((creatorId) => {
      const isLive = liveStatus?.find(live => live.creator_id === creatorId);
      const profile = profiles?.find(p => p.creator_id === creatorId);
      const liveName = isLive?.name?.replace(" (LIVE)", "") || "";
      const creatorName = profile?.display_name || liveName || "Creator";
      
      return {
        id: creatorId,
        creator_id: creatorId,
        name: creatorName,
        isLive: !!isLive, // Only live if they have "host" status in queue
        liveData: isLive,
        profile: {
          display_name: creatorName,
          description: profile?.description || "Hey there! I'm excited to connect with you.",
          avatar_url: profile?.avatar_url || null
        }
      };
    });

    // Sort: Live creators first, then by name
    const sortedCreators = creatorsWithStatus.sort((a, b) => {
      if (a.isLive && !b.isLive) return -1;
      if (!a.isLive && b.isLive) return 1;
      return a.name.localeCompare(b.name);
    });

    setCreators(sortedCreators);
    console.log("Fetched creators:", sortedCreators);
  };

  // Helper function to generate avatar placeholder
  const generateAvatarPlaceholder = (name: string) => {
    const colors = ["#FF6B6B", "#4ECDC4", "#45B7D1", "#96CEB4", "#FFEAA7", "#DDA0DD", "#98D8C8"];
    const initials = name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    const backgroundColor = colors[name.length % colors.length];
    return { initials, backgroundColor };
  };

  // Loading state
  if (loading) {
    return (
      <div style={{display:"flex", justifyContent:"center", alignItems:"center", height:"100vh"}}>
        <div>Loading...</div>
      </div>
    );
  }

  // Auth form
  if (!user) {
    return (
      <div style={{padding:"50px", maxWidth:"400px", margin:"0 auto"}}>
        <h1 style={{textAlign:"center", marginBottom:"30px"}}>Friendsly</h1>
        <form onSubmit={handleAuth}>
          <input
            type="email"
            placeholder="Email"
            value={authForm.email}
            onChange={(e) => setAuthForm({...authForm, email: e.target.value})}
            required
            style={{width:"100%", padding:"12px", margin:"8px 0", borderRadius:"4px", border:"1px solid #ddd"}}
          />
          <input
            type="password"
            placeholder="Password"
            value={authForm.password}
            onChange={(e) => setAuthForm({...authForm, password: e.target.value})}
            required
            style={{width:"100%", padding:"12px", margin:"8px 0", borderRadius:"4px", border:"1px solid #ddd"}}
          />
          {!authForm.isLogin && (
            <>
              <input
                type="text"
                placeholder="Display Name"
                value={authForm.displayName}
                onChange={(e) => setAuthForm({...authForm, displayName: e.target.value})}
                required
                style={{width:"100%", padding:"12px", margin:"8px 0", borderRadius:"4px", border:"1px solid #ddd"}}
              />
              <select
                value={authForm.selectedRole}
                onChange={(e) => setAuthForm({...authForm, selectedRole: e.target.value as "creator" | "fan"})}
                style={{width:"100%", padding:"12px", margin:"8px 0", borderRadius:"4px", border:"1px solid #ddd"}}
              >
                <option value="fan">Fan</option>
                <option value="creator">Creator</option>
              </select>
            </>
          )}
          <button 
            type="submit" 
            disabled={loading}
            style={{width:"100%", padding:"12px", margin:"8px 0", borderRadius:"4px", border:"none", backgroundColor:"#007bff", color:"white", cursor:"pointer"}}
          >
            {loading ? "Loading..." : (authForm.isLogin ? "Sign In" : "Create Account")}
          </button>
        </form>
        <button
          onClick={() => setAuthForm({...authForm, isLogin: !authForm.isLogin})}
          style={{background:"none", border:"none", color:"#007bff", cursor:"pointer", width:"100%", marginTop:"10px"}}
        >
          {authForm.isLogin ? "Need an account? Sign Up" : "Have an account? Sign In"}
        </button>
      </div>
    );
  }

  // Call interface - only shows when actually active
  if (isActive) {
    return (
      <div>
        <div style={{background:"#333", color:"white", padding:"10px"}}>
          {role === "host" ? `🔴 ${user.user_metadata?.name || "Creator"} - Live` : "💬 Your turn!"}
          {role === "host" && (
            <button 
              onClick={nextFan} 
              disabled={isTransitioning}
              style={{
                float:"right", 
                marginLeft:"10px",
                padding:"8px 16px",
                backgroundColor: isTransitioning ? "#999" : "#007bff",
                color:"white",
                border:"none",
                borderRadius:"4px",
                cursor: isTransitioning ? "not-allowed" : "pointer",
                opacity: isTransitioning ? 0.7 : 1
              }}
            >
              {isTransitioning ? "Transitioning..." : `Next (${queueCount})`}
            </button>
          )}
          {role === "fan" && (
            <button 
              onClick={leaveFan} 
              style={{float:"right", marginLeft:"10px", padding:"8px 16px", background:"#666", color:"white", border:"none", borderRadius:"4px"}}
            >
              Leave
            </button>
          )}
          <button 
            onClick={() => sb.auth.signOut()} 
            style={{float:"right", background:"#666", marginLeft:"10px", padding:"8px 16px", color:"white", border:"none", borderRadius:"4px"}}
          >
            Sign Out
          </button>
        </div>
        {currentRoomUrl ? (
          <iframe 
            src={currentRoomUrl} 
            allow="camera; microphone" 
            style={{width:"100%", height:"90vh", border:0}}
            onLoad={() => console.log("Iframe loaded successfully with URL:", currentRoomUrl)}
            onError={() => console.error("Iframe failed to load URL:", currentRoomUrl)}
          />
        ) : (
          <div style={{display:"flex", alignItems:"center", justifyContent:"center", height:"90vh", background:"#f5f5f5"}}>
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
        {creators.length === 0 ? (
          <div style={{textAlign:"center", padding:"50px"}}>
            <p>No creators available right now</p>
            <p>Check back later!</p>
          </div>
        ) : (
          <div style={{display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(280px, 1fr))", gap:"20px"}}>
            {creators.map(creator => {
              const avatar = generateAvatarPlaceholder(creator.name);
              return (
                <div 
                  key={creator.id}
                  style={{
                    border: creator.isLive ? "3px solid #dc3545" : "1px solid #ddd",
                    padding:"20px", 
                    borderRadius:"12px",
                    backgroundColor: creator.isLive ? "#fff3cd" : "#f9f9f9",
                    cursor: "pointer",
                    transition: "transform 0.2s, box-shadow 0.2s",
                    position: "relative"
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = "translateY(-2px)";
                    e.currentTarget.style.boxShadow = creator.isLive 
                      ? "0 6px 20px rgba(220, 53, 69, 0.3)" 
                      : "0 4px 12px rgba(0,0,0,0.1)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = "translateY(0)";
                    e.currentTarget.style.boxShadow = "none";
                  }}
                >
                  {/* Live Badge */}
                  {creator.isLive && (
                    <div style={{
                      position: "absolute",
                      top: "-5px",
                      right: "-5px",
                      backgroundColor: "#dc3545",
                      color: "white",
                      padding: "4px 8px",
                      borderRadius: "12px",
                      fontSize: "10px",
                      fontWeight: "bold",
                      textTransform: "uppercase",
                      boxShadow: "0 2px 4px rgba(0,0,0,0.2)"
                    }}>
                      LIVE
                    </div>
                  )}
                  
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
                      marginRight: "15px",
                      border: creator.isLive ? "2px solid #dc3545" : "none"
                    }}>
                      {avatar.initials}
                    </div>
                    <div>
                      <h3 style={{ margin: "0 0 5px 0", fontSize: "18px" }}>{creator.name}</h3>
                      <div style={{ 
                        color: creator.isLive ? "#dc3545" : "#6c757d", 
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
                    <span>Available for bookings</span>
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
      </div>
    );
  }

  // Main dashboard
  return (
    <div style={{padding:"50px", textAlign:"center"}}>
      <div style={{position:"absolute", top:"10px", right:"10px"}}>
        <span style={{marginRight:"10px"}}>{user.user_metadata?.name || "User"} ({userRole})</span>
        <button 
          onClick={() => sb.auth.signOut()} 
          style={{padding:"5px 10px", background:"#666", color:"white", border:"none", borderRadius:"4px"}}
        >
          Sign Out
        </button>
      </div>
      
      <h1>Friendsly</h1>
      
      {userRole === "creator" && (
        <button 
          onClick={goLive} 
          style={{padding:"20px", margin:"10px", background:"red", color:"white", border:"none", borderRadius:"4px", fontSize:"16px"}}
        >
          Go Live
        </button>
      )}
      
      <button 
        onClick={() => { fetchCreators(); setViewMode("explore"); }} 
        style={{padding:"20px", margin:"10px", background:"blue", color:"white", border:"none", borderRadius:"4px", fontSize:"16px"}}
      >
        Explore Creators
      </button>
      
      {role === "fan" && (
        <div style={{marginTop:"30px", padding:"20px", backgroundColor:"#f8f9fa", borderRadius:"8px", border:"1px solid #dee2e6", maxWidth:"400px", margin:"30px auto 0"}}>
          <h3 style={{margin:"0 0 10px 0", color:"#495057"}}>🎯 You're in the queue!</h3>
          <p style={{margin:"5px 0 0 0", fontSize:"14px", color:"#868e96"}}>
            You'll automatically be connected to the call when it's your turn.
          </p>
        </div>
      )}
    </div>
  );
}