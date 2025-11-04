import React, { useState, useRef } from 'react';
import { 
  Camera, 
  Upload, 
  Save, 
  Plus, 
  Trash2, 
  X,
  Instagram, 
  Twitter, 
  Youtube, 
  Globe,
  MapPin,
  Link,
  Tag,
  DollarSign,
  Clock,
  Star,
  Users,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Badge, Avatar } from '../ui';
import { sb } from '../../app/supabase';

interface CreatorProfileSetupProps {
  userId: string;
  existingProfile?: any;
  onSave: (profileData: any) => Promise<void>;
  onCancel?: () => void;
}

interface ProfileData {
  displayName: string;
  bio: string;
  location: string;
  websiteUrl: string;
  socialLinks: {
    instagram: string;
    twitter: string;
    youtube: string;
  };
  tags: string[];
  avatarUrl: string;
  bannerUrl: string;
  liveRate: number;
  scheduledRate: number;
  minDuration: number;
}

interface SubscriptionBundle {
  title: string;
  description: string;
  price: number;
  duration_days: number;
  features: string[];
  max_subscribers?: number;
}

export function CreatorProfileSetup({ 
  userId, 
  existingProfile, 
  onSave, 
  onCancel 
}: CreatorProfileSetupProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);

  const [profileData, setProfileData] = useState<ProfileData>({
    displayName: existingProfile?.display_name || '',
    bio: existingProfile?.bio || '',
    location: existingProfile?.location || '',
    websiteUrl: existingProfile?.website_url || '',
    socialLinks: {
      instagram: existingProfile?.social_links?.instagram || '',
      twitter: existingProfile?.social_links?.twitter || '',
      youtube: existingProfile?.social_links?.youtube || ''
    },
    tags: existingProfile?.tags || [],
    avatarUrl: existingProfile?.avatar_url || '',
    bannerUrl: existingProfile?.banner_url || '',
    liveRate: existingProfile?.live_rate_per_minute || 5.00,
    scheduledRate: existingProfile?.scheduled_rate_per_minute || 10.00,
    minDuration: existingProfile?.min_call_duration || 1
  });

  const [bundles, setBundles] = useState<SubscriptionBundle[]>([
    {
      title: '',
      description: '',
      price: 0,
      duration_days: 30,
      features: [''],
      max_subscribers: undefined
    }
  ]);

  const [newTag, setNewTag] = useState('');

  const steps = [
    { id: 1, title: 'Basic Info', description: 'Tell us about yourself' },
    { id: 2, title: 'Profile Media', description: 'Add photos and visuals' },
    { id: 3, title: 'Pricing', description: 'Set your per-minute rates' },
    { id: 4, title: 'Social & Links', description: 'Connect your social media' },
    { id: 5, title: 'Subscription Plans', description: 'Set up your offerings' },
    { id: 6, title: 'Review & Publish', description: 'Review and go live' }
  ];

  const validateStep = (step: number): boolean => {
    const newErrors: Record<string, string> = {};

    switch (step) {
      case 1:
        if (!profileData.displayName.trim()) {
          newErrors.displayName = 'Display name is required';
        }
        if (!profileData.bio.trim()) {
          newErrors.bio = 'Bio is required';
        }
        break;
      case 4:
        bundles.forEach((bundle, index) => {
          if (!bundle.title.trim()) {
            newErrors[`bundle_${index}_title`] = 'Bundle title is required';
          }
          if (bundle.price <= 0) {
            newErrors[`bundle_${index}_price`] = 'Price must be greater than 0';
          }
          if (bundle.features.filter(f => f.trim()).length === 0) {
            newErrors[`bundle_${index}_features`] = 'At least one feature is required';
          }
        });
        break;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    setCurrentStep(currentStep - 1);
  };

  const handleAddTag = () => {
    if (newTag.trim() && !profileData.tags.includes(newTag.trim())) {
      setProfileData({
        ...profileData,
        tags: [...profileData.tags, newTag.trim()]
      });
      setNewTag('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setProfileData({
      ...profileData,
      tags: profileData.tags.filter(tag => tag !== tagToRemove)
    });
  };

  const handleAddBundle = () => {
    setBundles([
      ...bundles,
      {
        title: '',
        description: '',
        price: 0,
        duration_days: 30,
        features: [''],
        max_subscribers: undefined
      }
    ]);
  };

  const handleRemoveBundle = (index: number) => {
    setBundles(bundles.filter((_, i) => i !== index));
  };

  const handleBundleChange = (index: number, field: keyof SubscriptionBundle, value: any) => {
    const newBundles = [...bundles];
    newBundles[index] = { ...newBundles[index], [field]: value };
    setBundles(newBundles);
  };

  const handleAddFeature = (bundleIndex: number) => {
    const newBundles = [...bundles];
    newBundles[bundleIndex].features.push('');
    setBundles(newBundles);
  };

  const handleRemoveFeature = (bundleIndex: number, featureIndex: number) => {
    const newBundles = [...bundles];
    newBundles[bundleIndex].features = newBundles[bundleIndex].features.filter((_, i) => i !== featureIndex);
    setBundles(newBundles);
  };

  const handleFeatureChange = (bundleIndex: number, featureIndex: number, value: string) => {
    const newBundles = [...bundles];
    newBundles[bundleIndex].features[featureIndex] = value;
    setBundles(newBundles);
  };

  const handleFileUpload = async (type: 'avatar' | 'banner', file: File) => {
    try {
      console.log(`🔄 Uploading ${type} image:`, file.name);
      
      // Create a unique filename
      const fileExt = file.name.split('.').pop();
      const fileName = `${userId}/${type}_${Date.now()}.${fileExt}`;
      
      // Upload to Supabase Storage
      const { data, error } = await sb.storage
        .from('creator-media')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: true
        });
      
      if (error) {
        console.error('Upload error:', error);
        alert(`Failed to upload ${type} image. Please try again.`);
        return;
      }
      
      // Get the public URL
      const { data: { publicUrl } } = sb.storage
        .from('creator-media')
        .getPublicUrl(fileName);
      
      console.log(`✅ ${type} uploaded successfully:`, publicUrl);
      
      // Update the profile data with the uploaded URL
      setProfileData({
        ...profileData,
        [type === 'avatar' ? 'avatarUrl' : 'bannerUrl']: publicUrl
      });
      
    } catch (error) {
      console.error(`Error uploading ${type}:`, error);
      alert(`Failed to upload ${type} image. Please try again.`);
    }
  };

  const handleSubmit = async () => {
    if (!validateStep(currentStep)) return;

    setIsLoading(true);
    try {
      const completeProfileData = {
        ...profileData,
        bundles: bundles.filter(bundle => bundle.title.trim() && bundle.price > 0)
      };
      
      await onSave(completeProfileData);
    } catch (error) {
      console.error('Error saving profile:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getSocialIcon = (platform: string) => {
    switch (platform) {
      case 'instagram': return <Instagram className="w-4 h-4" />;
      case 'twitter': return <Twitter className="w-4 h-4" />;
      case 'youtube': return <Youtube className="w-4 h-4" />;
      default: return <Globe className="w-4 h-4" />;
    }
  };

  return (
    <div 
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onCancel?.();
        }
      }}
    >
      <div className="bg-gray-50 w-full h-full overflow-y-auto py-8">
      <div className="max-w-4xl mx-auto px-6">
        {/* Close Button */}
        {onCancel && (
          <div className="flex justify-end mb-4">
            <Button
              onClick={onCancel}
              variant="ghost"
              size="sm"
              className="text-gray-500 hover:text-gray-700"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>
        )}
        
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {existingProfile ? 'Update Your Profile' : 'Set Up Your Creator Profile'}
          </h1>
          <p className="text-gray-600">
            Create an amazing profile that showcases who you are and what you offer
          </p>
        </div>

        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            {steps.map((step, index) => (
              <div key={step.id} className="flex items-center">
                <div className={`
                  flex items-center justify-center w-10 h-10 rounded-full border-2 font-semibold text-sm
                  ${currentStep >= step.id 
                    ? 'bg-blue-500 border-blue-500 text-white' 
                    : 'bg-white border-gray-300 text-gray-500'
                  }
                `}>
                  {currentStep > step.id ? (
                    <CheckCircle className="w-5 h-5" />
                  ) : (
                    step.id
                  )}
                </div>
                {index < steps.length - 1 && (
                  <div className={`
                    w-16 h-0.5 mx-2
                    ${currentStep > step.id ? 'bg-blue-500' : 'bg-gray-300'}
                  `} />
                )}
              </div>
            ))}
          </div>
          <div className="flex justify-between mt-2">
            {steps.map((step) => (
              <div key={step.id} className="text-center" style={{ width: '120px' }}>
                <div className="text-sm font-medium text-gray-900">{step.title}</div>
                <div className="text-xs text-gray-500">{step.description}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Step Content */}
        <Card className="mb-8">
          <CardContent className="p-8">
            {/* Step 1: Basic Info */}
            {currentStep === 1 && (
              <div className="space-y-6">
                <div className="text-center mb-6">
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">Tell us about yourself</h2>
                  <p className="text-gray-600">This information will help fans discover and connect with you</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Display Name *
                    </label>
                    <Input
                      value={profileData.displayName}
                      onChange={(e) => setProfileData({ ...profileData, displayName: e.target.value })}
                      placeholder="Your display name"
                      className={errors.displayName ? 'border-red-500' : ''}
                    />
                    {errors.displayName && (
                      <p className="text-red-500 text-sm mt-1">{errors.displayName}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Location
                    </label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                      <Input
                        value={profileData.location}
                        onChange={(e) => setProfileData({ ...profileData, location: e.target.value })}
                        placeholder="Your location"
                        className="pl-10"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Bio *
                  </label>
                  <textarea
                    value={profileData.bio}
                    onChange={(e) => setProfileData({ ...profileData, bio: e.target.value })}
                    placeholder="Tell people about yourself, your interests, and what makes you unique..."
                    className={`w-full p-3 border rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                      errors.bio ? 'border-red-500' : 'border-gray-300'
                    }`}
                    rows={4}
                  />
                  {errors.bio && (
                    <p className="text-red-500 text-sm mt-1">{errors.bio}</p>
                  )}
                  <p className="text-gray-500 text-sm mt-1">
                    {profileData.bio.length}/500 characters
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Tags
                  </label>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {profileData.tags.map((tag, index) => (
                      <Badge key={index} variant="default" className="flex items-center space-x-1">
                        <span>{tag}</span>
                        <button
                          onClick={() => handleRemoveTag(tag)}
                          className="text-gray-500 hover:text-red-500"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                  <div className="flex space-x-2">
                    <div className="relative flex-1">
                      <Tag className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                      <Input
                        value={newTag}
                        onChange={(e) => setNewTag(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleAddTag()}
                        placeholder="Add a tag (e.g., fitness, music, gaming)"
                        className="pl-10"
                      />
                    </div>
                    <Button onClick={handleAddTag} className="glass-button text-gray-800 border-purple-400/30">
                      Add
                    </Button>
                  </div>
                  <p className="text-gray-500 text-sm mt-1">
                    Tags help people discover your content
                  </p>
                </div>
              </div>
            )}

            {/* Step 2: Profile Media */}
            {currentStep === 2 && (
              <div className="space-y-6">
                <div className="text-center mb-6">
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">Add your photos</h2>
                  <p className="text-gray-600">Make a great first impression with high-quality images</p>
                </div>

                {/* Banner Upload */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-4">
                    Cover Photo
                  </label>
                  <div 
                    className="relative h-48 bg-gradient-to-r from-purple-600 via-pink-600 to-blue-600 rounded-lg overflow-hidden cursor-pointer group"
                    onClick={() => bannerInputRef.current?.click()}
                  >
                    {profileData.bannerUrl && (
                      <img 
                        src={profileData.bannerUrl} 
                        alt="Banner" 
                        className="w-full h-full object-cover"
                      />
                    )}
                    <div className="absolute inset-0 bg-black/30 group-hover:bg-black/50 transition-colors flex items-center justify-center">
                      <div className="text-white text-center">
                        <Camera className="w-8 h-8 mx-auto mb-2" />
                        <p className="font-medium">
                          {profileData.bannerUrl ? 'Change cover photo' : 'Add cover photo'}
                        </p>
                        <p className="text-sm opacity-75">Recommended: 1200x300px</p>
                      </div>
                    </div>
                  </div>
                  <input
                    ref={bannerInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => e.target.files?.[0] && handleFileUpload('banner', e.target.files[0])}
                    className="hidden"
                  />
                </div>

                {/* Avatar Upload */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-4">
                    Profile Picture
                  </label>
                  <div className="flex items-center space-x-6">
                    <div 
                      className="relative cursor-pointer group"
                      onClick={() => avatarInputRef.current?.click()}
                    >
                      <Avatar
                        name={profileData.displayName}
                        src={profileData.avatarUrl}
                        size="xl"
                        className="border-4 border-white shadow-lg"
                      />
                      <div className="absolute inset-0 bg-black/30 group-hover:bg-black/50 transition-colors rounded-full flex items-center justify-center">
                        <Camera className="w-6 h-6 text-white" />
                      </div>
                    </div>
                    <div>
                      <Button
                        onClick={() => avatarInputRef.current?.click()}
                        className="mb-2 glass-button text-gray-800 border-purple-400/30"
                      >
                        <Upload className="w-4 h-4 mr-2" />
                        Upload Photo
                      </Button>
                      <p className="text-sm text-gray-500">
                        Recommended: Square image, at least 400x400px
                      </p>
                    </div>
                  </div>
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => e.target.files?.[0] && handleFileUpload('avatar', e.target.files[0])}
                    className="hidden"
                  />
                </div>
              </div>
            )}

            {/* Step 3: Pricing */}
            {currentStep === 3 && (
              <div className="space-y-6">
                <div className="text-center mb-6">
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">Set your pricing</h2>
                  <p className="text-gray-600">Configure your per-minute rates for different call types</p>
                </div>

                <div className="glass-card rounded-2xl p-6 border-purple-300/30 bg-purple-50/20">
                  <div className="flex items-start space-x-3 mb-4">
                    <AlertCircle className="w-5 h-5 text-purple-600 flex-shrink-0 mt-0.5" />
                    <div className="text-sm text-gray-700">
                      <p className="font-semibold mb-1">How pricing works:</p>
                      <ul className="list-disc list-inside space-y-1">
                        <li>Fans are charged per minute of call time</li>
                        <li>Duration is rounded up to the nearest minute</li>
                        <li>Payment is pre-authorized before the call starts</li>
                        <li>You can change these rates anytime</li>
                      </ul>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Live Queue Rate */}
                  <div className="glass-card-light rounded-2xl p-6 border-red-300/30">
                    <div className="flex items-center space-x-3 mb-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-pink-500 rounded-xl flex items-center justify-center shadow-md">
                        <DollarSign className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-900">Live Queue Calls</h3>
                        <p className="text-xs text-gray-600">Instant live sessions</p>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Rate per minute ($)
                      </label>
                      <div className="relative">
                        <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <Input
                          type="number"
                          value={profileData.liveRate}
                          onChange={(e) => setProfileData({ ...profileData, liveRate: parseFloat(e.target.value) || 0 })}
                          placeholder="5.00"
                          step="0.50"
                          min="0.50"
                          className="pl-10 text-lg font-bold"
                        />
                      </div>
                      <p className="text-xs text-gray-500 mt-2">
                        Example: 10 min call = ${(profileData.liveRate * 10).toFixed(2)}
                      </p>
                    </div>
                  </div>

                  {/* Scheduled Session Rate */}
                  <div className="glass-card-light rounded-2xl p-6 border-purple-300/30">
                    <div className="flex items-center space-x-3 mb-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center shadow-md">
                        <Clock className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-900">Scheduled Sessions</h3>
                        <p className="text-xs text-gray-600">Booked 1:1 calls</p>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Rate per minute ($)
                      </label>
                      <div className="relative">
                        <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <Input
                          type="number"
                          value={profileData.scheduledRate}
                          onChange={(e) => setProfileData({ ...profileData, scheduledRate: parseFloat(e.target.value) || 0 })}
                          placeholder="10.00"
                          step="0.50"
                          min="0.50"
                          className="pl-10 text-lg font-bold"
                        />
                      </div>
                      <p className="text-xs text-gray-500 mt-2">
                        Example: 30 min call = ${(profileData.scheduledRate * 30).toFixed(2)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Minimum Duration */}
                <div className="glass-card-light rounded-2xl p-4 border-gray-300/30">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Minimum call duration (minutes)
                  </label>
                  <Input
                    type="number"
                    value={profileData.minDuration}
                    onChange={(e) => setProfileData({ ...profileData, minDuration: parseInt(e.target.value) || 1 })}
                    placeholder="1"
                    min="1"
                    max="10"
                  />
                  <p className="text-xs text-gray-500 mt-2">
                    Even if a call is shorter, fans will be charged for at least this many minutes
                  </p>
                </div>
              </div>
            )}

            {/* Step 4: Social & Links */}
            {currentStep === 4 && (
              <div className="space-y-6">
                <div className="text-center mb-6">
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">Connect your social media</h2>
                  <p className="text-gray-600">Help fans find you on other platforms</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Website
                  </label>
                  <div className="relative">
                    <Link className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <Input
                      value={profileData.websiteUrl}
                      onChange={(e) => setProfileData({ ...profileData, websiteUrl: e.target.value })}
                      placeholder="https://your-website.com"
                      className="pl-10"
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-900">Social Media Links</h3>
                  
                  {Object.entries(profileData.socialLinks).map(([platform, url]) => (
                    <div key={platform}>
                      <label className="block text-sm font-medium text-gray-700 mb-2 capitalize">
                        {platform}
                      </label>
                      <div className="relative">
                        <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                          {getSocialIcon(platform)}
                        </div>
                        <Input
                          value={url}
                          onChange={(e) => setProfileData({
                            ...profileData,
                            socialLinks: { 
                              ...profileData.socialLinks, 
                              [platform]: e.target.value 
                            }
                          })}
                          placeholder={`Your ${platform} profile URL`}
                          className="pl-10"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Step 5: Subscription Plans */}
            {currentStep === 5 && (
              <div className="space-y-6">
                <div className="text-center mb-6">
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">Create subscription plans</h2>
                  <p className="text-gray-600">Offer different tiers to monetize your content</p>
                </div>

                {bundles.map((bundle, bundleIndex) => (
                  <Card key={bundleIndex} className="border-2 border-dashed border-gray-300">
                    <CardHeader className="flex flex-row items-center justify-between">
                      <CardTitle className="text-lg">
                        Subscription Plan {bundleIndex + 1}
                      </CardTitle>
                      {bundles.length > 1 && (
                        <Button
                          onClick={() => handleRemoveBundle(bundleIndex)}
                          variant="ghost"
                          size="sm"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Plan Title *
                          </label>
                          <Input
                            value={bundle.title}
                            onChange={(e) => handleBundleChange(bundleIndex, 'title', e.target.value)}
                            placeholder="e.g., Basic Access, VIP Experience"
                            className={errors[`bundle_${bundleIndex}_title`] ? 'border-red-500' : ''}
                          />
                          {errors[`bundle_${bundleIndex}_title`] && (
                            <p className="text-red-500 text-sm mt-1">{errors[`bundle_${bundleIndex}_title`]}</p>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Price *
                            </label>
                            <div className="relative">
                              <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                              <Input
                                type="number"
                                value={bundle.price}
                                onChange={(e) => handleBundleChange(bundleIndex, 'price', parseFloat(e.target.value) || 0)}
                                placeholder="9.99"
                                step="0.01"
                                className={`pl-10 ${errors[`bundle_${bundleIndex}_price`] ? 'border-red-500' : ''}`}
                              />
                            </div>
                            {errors[`bundle_${bundleIndex}_price`] && (
                              <p className="text-red-500 text-sm mt-1">{errors[`bundle_${bundleIndex}_price`]}</p>
                            )}
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Duration (days)
                            </label>
                            <div className="relative">
                              <Clock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                              <Input
                                type="number"
                                value={bundle.duration_days}
                                onChange={(e) => handleBundleChange(bundleIndex, 'duration_days', parseInt(e.target.value) || 30)}
                                placeholder="30"
                                className="pl-10"
                              />
                            </div>
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Description
                        </label>
                        <textarea
                          value={bundle.description}
                          onChange={(e) => handleBundleChange(bundleIndex, 'description', e.target.value)}
                          placeholder="Describe what subscribers get with this plan..."
                          className="w-full p-3 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          rows={2}
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Features *
                        </label>
                        {bundle.features.map((feature, featureIndex) => (
                          <div key={featureIndex} className="flex items-center space-x-2 mb-2">
                            <Input
                              value={feature}
                              onChange={(e) => handleFeatureChange(bundleIndex, featureIndex, e.target.value)}
                              placeholder="Feature description"
                              className="flex-1"
                            />
                            <Button
                              onClick={() => handleRemoveFeature(bundleIndex, featureIndex)}
                              variant="ghost"
                              size="sm"
                              disabled={bundle.features.length === 1}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        ))}
                        <Button
                          onClick={() => handleAddFeature(bundleIndex)}
                          variant="ghost"
                          size="sm"
                        >
                          <Plus className="w-4 h-4 mr-2" />
                          Add Feature
                        </Button>
                        {errors[`bundle_${bundleIndex}_features`] && (
                          <p className="text-red-500 text-sm mt-1">{errors[`bundle_${bundleIndex}_features`]}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Max Subscribers (Optional)
                        </label>
                        <div className="relative">
                          <Users className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                          <Input
                            type="number"
                            value={bundle.max_subscribers || ''}
                            onChange={(e) => handleBundleChange(bundleIndex, 'max_subscribers', e.target.value ? parseInt(e.target.value) : undefined)}
                            placeholder="Leave empty for unlimited"
                            className="pl-10"
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}

                <Button
                  onClick={handleAddBundle}
                  variant="ghost"
                  className="w-full border-2 border-dashed border-gray-300 hover:border-blue-400 hover:bg-blue-50"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Another Plan
                </Button>
              </div>
            )}

            {/* Step 6: Review & Publish */}
            {currentStep === 6 && (
              <div className="space-y-6">
                <div className="text-center mb-6">
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">Review your profile</h2>
                  <p className="text-gray-600">Make sure everything looks perfect before publishing</p>
                </div>

                {/* Profile Preview */}
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-start space-x-4 mb-6">
                      <Avatar
                        name={profileData.displayName}
                        src={profileData.avatarUrl}
                        size="xl"
                      />
                      <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 mb-1">{profileData.displayName}</h3>
                        {profileData.location && (
                          <p className="text-gray-600 mb-2 flex items-center">
                            <MapPin className="w-4 h-4 mr-1" />
                            {profileData.location}
                          </p>
                        )}
                        <p className="text-gray-700 mb-3">{profileData.bio}</p>
                        {profileData.tags.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {profileData.tags.map((tag, index) => (
                              <Badge key={index} variant="default">{tag}</Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {bundles.filter(b => b.title.trim() && b.price > 0).length > 0 && (
                      <div>
                        <h4 className="font-semibold text-gray-900 mb-3">Subscription Plans</h4>
                        <div className="grid gap-4">
                          {bundles
                            .filter(bundle => bundle.title.trim() && bundle.price > 0)
                            .map((bundle, index) => (
                              <div key={index} className="border border-gray-200 rounded-lg p-4">
                                <div className="flex justify-between items-start mb-2">
                                  <h5 className="font-semibold text-gray-900">{bundle.title}</h5>
                                  <span className="text-lg font-bold text-blue-600">
                                    ${bundle.price.toFixed(2)}/{bundle.duration_days}d
                                  </span>
                                </div>
                                {bundle.description && (
                                  <p className="text-gray-600 text-sm mb-2">{bundle.description}</p>
                                )}
                                <ul className="text-sm text-gray-700">
                                  {bundle.features.filter(f => f.trim()).map((feature, fIndex) => (
                                    <li key={fIndex} className="flex items-center">
                                      <CheckCircle className="w-3 h-3 text-green-500 mr-2" />
                                      {feature}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Checklist */}
                <Card>
                  <CardHeader>
                    <CardTitle>Pre-launch Checklist</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center space-x-2">
                        <CheckCircle className="w-5 h-5 text-green-500" />
                        <span className="text-gray-700">Profile information completed</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        {profileData.avatarUrl ? (
                          <CheckCircle className="w-5 h-5 text-green-500" />
                        ) : (
                          <AlertCircle className="w-5 h-5 text-yellow-500" />
                        )}
                        <span className="text-gray-700">Profile picture uploaded</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        {bundles.some(b => b.title.trim() && b.price > 0) ? (
                          <CheckCircle className="w-5 h-5 text-green-500" />
                        ) : (
                          <AlertCircle className="w-5 h-5 text-yellow-500" />
                        )}
                        <span className="text-gray-700">At least one subscription plan created</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Navigation Buttons */}
        <div className="flex justify-between">
          <div>
            {currentStep > 1 && (
              <Button onClick={handlePrevious} variant="ghost">
                Previous
              </Button>
            )}
            {onCancel && (
              <Button onClick={onCancel} variant="ghost" className="ml-2">
                Cancel
              </Button>
            )}
          </div>
          
          <div>
            {currentStep < steps.length ? (
              <Button onClick={handleNext} variant="primary">
                Next
              </Button>
            ) : (
              <Button 
                onClick={handleSubmit} 
                variant="primary"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                    Publishing...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Publish Profile
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}
