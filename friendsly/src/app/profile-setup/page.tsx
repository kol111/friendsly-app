"use client";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { sb } from "../supabase";
import { CreatorProfileSetup } from "@/components";

export default function ProfileSetupPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [userId, setUserId] = useState<string>("");
  const [userRole, setUserRole] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [existingProfile, setExistingProfile] = useState<any>(null);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const { data: { session } } = await sb.auth.getSession();
      
      if (!session) {
        // Redirect to main page if not authenticated
        router.push('/');
        return;
      }

      const currentUser = session.user;
      setUser(currentUser);
      setUserId(currentUser.id);

      // Get user role from metadata (same as main page)
      const role = currentUser.user_metadata?.role || "fan";
      setUserRole(role);

      console.log('🔍 Profile Setup - User:', currentUser.email);
      console.log('🔍 Profile Setup - User metadata:', currentUser.user_metadata);
      console.log('🔍 Profile Setup - User role:', role);

      // Only creators can access profile setup
      if (role !== "creator") {
        console.log('❌ Access denied - user role is:', role, 'but expected "creator"');
        router.push('/');
        return;
      }

      console.log('✅ Access granted - user is a creator');

      // Check for existing profile
      const { data: profileData, error: profileError } = await sb
        .from("creator_profiles")
        .select("*")
        .eq("creator_id", currentUser.id)
        .single();

      if (!profileError && profileData) {
        setExistingProfile(profileData);
      }

    } catch (error) {
      console.error("Auth check error:", error);
      router.push('/');
    } finally {
      setLoading(false);
    }
  };

  const handleProfileSave = async (profileData: any) => {
    if (!userId || userRole !== "creator") return;

    try {
      console.log('🔍 Enhanced Profile Save:', profileData);

      // Update creator profile with pricing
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
          live_rate_per_minute: profileData.liveRate || 5.00,
          scheduled_rate_per_minute: profileData.scheduledRate || 10.00,
          min_call_duration: profileData.minDuration || 1,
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
        const bundlesToInsert = profileData.bundles.map((bundle: any) => ({
          creator_id: userId,
          title: bundle.title,
          description: bundle.description,
          price: bundle.price,
          duration_days: bundle.duration_days,
          features: bundle.features,
          max_subscribers: bundle.max_subscribers,
          is_active: true,
          created_at: new Date().toISOString()
        }));

        const { error: bundleError } = await sb
          .from("subscription_bundles")
          .insert(bundlesToInsert);

        if (bundleError) {
          console.error("Error creating bundles:", bundleError);
          throw new Error(bundleError.message);
        }
      }

      console.log('✅ Profile saved successfully!');
      
      // Redirect back to main page with success
      router.push('/?profile=success');

    } catch (error) {
      console.error("Error saving profile:", error);
      alert("Error saving profile. Please try again.");
    }
  };

  const handleCancel = () => {
    router.push('/');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading profile setup...</p>
        </div>
      </div>
    );
  }

  if (!user || userRole !== "creator") {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h1>
          <p className="text-gray-600 mb-6">Only creators can access profile setup.</p>
          <button 
            onClick={() => router.push('/')}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <CreatorProfileSetup
        userId={userId}
        existingProfile={existingProfile}
        onSave={handleProfileSave}
        onCancel={handleCancel}
      />
    </div>
  );
}
