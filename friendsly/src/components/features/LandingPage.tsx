import React, { useState } from 'react';
import { Star, Play, MessageCircle, Calendar, Video, Users, ArrowRight, Check, Heart, Clock } from 'lucide-react';
import { Button, Card, CardContent, Input } from '../ui';

interface LandingPageProps {
  onGetStarted: () => void;
}

export function LandingPage({ onGetStarted }: LandingPageProps) {
  const [email, setEmail] = useState('');

  const handleJoinWaitlist = (e: React.FormEvent) => {
    e.preventDefault();
    // Handle waitlist signup
    console.log('Joining waitlist with email:', email);
    alert('Thanks for joining the waitlist! We\'ll notify you when we launch.');
    setEmail('');
  };

  return (
    <div className="min-h-screen bg-gradient-mesh relative overflow-hidden">
      {/* Floating Gradient Orbs - Lighter */}
      <div className="gradient-orb w-[500px] h-[500px] bg-purple-400 top-0 left-0" style={{animationDelay: '0s'}} />
      <div className="gradient-orb w-[400px] h-[400px] bg-pink-400 bottom-0 right-0" style={{animationDelay: '5s'}} />
      <div className="gradient-orb w-[350px] h-[350px] bg-cyan-400 top-1/2 right-1/4" style={{animationDelay: '10s'}} />
      
      {/* Header */}
      <header className="relative z-50 glass-card-light sticky top-0 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex items-center">
              <div className="text-2xl font-bold text-gradient-purple">
                friendsly
              </div>
            </div>

            {/* Navigation */}
            <nav className="hidden md:flex items-center space-x-8">
              <a href="#creators" className="text-gray-700 hover:text-purple-600 transition-colors smooth-transition font-medium">Creators</a>
              <a href="#patrons" className="text-gray-700 hover:text-purple-600 transition-colors smooth-transition font-medium">Patrons</a>
              <a href="#pricing" className="text-gray-700 hover:text-purple-600 transition-colors smooth-transition font-medium">Pricing</a>
              <a href="#bookings" className="text-gray-700 hover:text-purple-600 transition-colors smooth-transition font-medium">Bookings</a>
              <a href="#waitlist" className="text-gray-700 hover:text-purple-600 transition-colors smooth-transition font-medium">Waitlist</a>
            </nav>

            {/* CTA Button */}
            <Button 
              onClick={onGetStarted}
              className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white px-6 py-2 rounded-full shadow-lg shadow-purple-500/50 smooth-hover transform hover:scale-105"
            >
              JOIN NOW
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-20 pb-32 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16 relative z-10">
            {/* Large F Logo with Glow */}
            <div className="inline-flex items-center justify-center w-32 h-32 mb-8 mx-auto glass-card rounded-3xl glow-purple">
              <div className="text-8xl font-bold text-gradient">
                f
              </div>
            </div>

            <h1 className="text-5xl md:text-7xl font-bold mb-6">
              <span className="text-gray-800">Live Influencer Calls with</span>{' '}
              <br />
              <span className="text-gradient">
                friendsly
              </span>
            </h1>
            <p className="text-xl text-purple-700 mb-8 max-w-3xl mx-auto font-medium">
              launching q4 2025
            </p>
          </div>

          {/* Phone Mockups */}
          <div className="relative flex justify-center items-center space-x-8 mb-20">
            {/* Left Phone - Creator Profile */}
            <div className="transform rotate-12 hover:rotate-6 transition-transform duration-500">
              <div className="w-64 h-[500px] bg-gradient-to-br from-purple-400 to-purple-600 rounded-[3rem] p-2 shadow-2xl">
                <div className="w-full h-full bg-white rounded-[2.5rem] p-4 overflow-hidden">
                  <div className="text-center mb-4">
                    <div className="w-16 h-16 bg-purple-100 rounded-full mx-auto mb-2 flex items-center justify-center">
                      <span className="text-xl font-bold text-purple-600">GL</span>
                    </div>
                    <h3 className="font-bold text-gray-900">Gemma Long</h3>
                    <p className="text-purple-600 font-semibold">$30</p>
                  </div>
                  
                  <div className="bg-gray-50 rounded-lg p-3 mb-4">
                    <p className="text-xs text-gray-600 mb-2">
                      Gemma Long is a professional chef with years of experience at the Michelin star restaurant...
                    </p>
                    <div className="flex items-center space-x-2">
                      <div className="flex">
                        {[1,2,3,4,5].map(i => (
                          <Star key={i} className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                        ))}
                      </div>
                      <span className="text-xs text-gray-500">4.9 (127)</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 mb-4">
                    <div className="bg-purple-100 rounded-lg p-2 text-center">
                      <div className="text-xs font-semibold">10:00 AM</div>
                    </div>
                    <div className="bg-purple-100 rounded-lg p-2 text-center">
                      <div className="text-xs font-semibold">11:00 AM</div>
                    </div>
                    <div className="bg-purple-100 rounded-lg p-2 text-center">
                      <div className="text-xs font-semibold">1:00 PM</div>
                    </div>
                  </div>

                  <Button size="sm" className="w-full bg-purple-600 text-white">
                    Book Session
                  </Button>
                </div>
              </div>
            </div>

            {/* Center Phone - Live Call */}
            <div className="transform hover:scale-105 transition-transform duration-500 z-10">
              <div className="w-72 h-[550px] bg-gradient-to-br from-gray-800 to-black rounded-[3rem] p-2 shadow-2xl">
                <div className="w-full h-full bg-black rounded-[2.5rem] overflow-hidden relative">
                  {/* Video Call Interface */}
                  <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 to-black/80">
                    <div className="absolute top-4 left-4 right-4">
                      <div className="flex items-center justify-between">
                        <div className="bg-black/50 rounded-full px-3 py-1">
                          <span className="text-white text-sm font-medium">
                            friendsly
                          </span>
                        </div>
                        <div className="bg-red-500 rounded-full px-3 py-1 flex items-center space-x-1">
                          <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                          <span className="text-white text-xs font-bold">LIVE</span>
                        </div>
                      </div>
                    </div>

                    {/* Simulated person in call */}
                    <div className="absolute inset-x-4 top-20 bottom-20 bg-gradient-to-br from-purple-400/30 to-transparent rounded-2xl flex items-center justify-center">
                      <div className="text-center">
                        <div className="w-24 h-24 bg-purple-200 rounded-full mx-auto mb-4 flex items-center justify-center">
                          <span className="text-2xl font-bold text-purple-800">SC</span>
                        </div>
                        <p className="text-white font-medium">Star Chef</p>
                      </div>
                    </div>

                    {/* Call Controls */}
                    <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2">
                      <div className="flex items-center space-x-4">
                        <button className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                          <MessageCircle className="w-6 h-6 text-white" />
                        </button>
                        <button className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                          <Video className="w-6 h-6 text-white" />
                        </button>
                        <button className="w-12 h-12 bg-red-500 rounded-full flex items-center justify-center">
                          <span className="text-white font-bold">✕</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Phone - Empty for now */}
            <div className="transform -rotate-12 hover:-rotate-6 transition-transform duration-500">
              <div className="w-64 h-[500px] bg-gradient-to-br from-gray-200 to-gray-300 rounded-[3rem] p-2 shadow-2xl">
                <div className="w-full h-full bg-white rounded-[2.5rem] flex items-center justify-center">
                  <div className="text-center text-gray-400">
                    <Users className="w-12 h-12 mx-auto mb-2" />
                    <p className="text-sm">Coming Soon</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-800 mb-4">
              From fitness experts to business coaches, find the
            </h2>
            <h2 className="text-4xl font-bold mb-8">
              <span className="text-gradient">perfect mentor</span> <span className="text-gray-800">for your journey.</span>
            </h2>
          </div>

          {/* Creator Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-20">
            {[
              { name: "Jay-Z", category: "Business", price: "$150", rating: "4.9", sessions: "1.2M" },
              { name: "Jay-Z", category: "Music", price: "$200", rating: "5.0", sessions: "980K" },
              { name: "Jay-Z", category: "Investing", price: "$300", rating: "4.8", sessions: "750K" },
              { name: "Jay-Z", category: "Lifestyle", price: "$100", rating: "4.9", sessions: "1.5M" }
            ].map((creator, index) => (
              <div key={index} className="glass-card glass-card-shimmer rounded-3xl p-6 smooth-hover hover:scale-105 border-purple-400/30 hover:border-purple-500/60 cursor-pointer shadow-xl shadow-purple-200/50 hover:shadow-2xl hover:shadow-purple-300/60">
                <div className="flex items-center space-x-3 mb-4 relative z-10">
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center shadow-lg shadow-purple-500/50">
                    <span className="text-white font-bold">JZ</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900">{creator.name}</h3>
                    <p className="text-purple-600 text-sm font-medium">{creator.category}</p>
                  </div>
                </div>
                
                <p className="text-gray-600 text-sm mb-4 relative z-10">
                  Shawn Corey Carter is an American rapper, entrepreneur, and media mogul who first gained...
                </p>

                <div className="flex items-center justify-between text-sm mb-4 relative z-10">
                  <div className="flex items-center space-x-1 text-gray-800">
                    <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                    <span className="font-semibold">{creator.rating}</span>
                  </div>
                  <span className="text-gray-500">{creator.sessions} sessions</span>
                </div>

                <div className="flex items-center justify-between relative z-10">
                  <span className="font-bold text-xl text-gradient-purple">{creator.price}</span>
                  <Button size="sm" className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 border-0 shadow-lg shadow-purple-500/50">
                    Connect
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Use Cases Section */}
      <section className="py-20 relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-800 mb-8">
              Do it with <span className="text-gradient">Friendsly</span>....
            </h2>
            <p className="text-xl text-gray-700">
              Real people getting real help from their favorite creators through live video chats 📱
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
            {[
              {
                icon: "👨‍🍳",
                title: "Text a Famous Chef for Advice",
                subtitle: "Exclusive cooking tips and live feedback",
                description: "Chat with a world-class chef to get live feedback on your steak searing, presentation, or any advice, cooking alongside the greats!",
                features: ["Exclusive kitchen content", "Live chef approval", "Pro cooking tips", "Personalized recipes"]
              },
              {
                icon: "💕",
                title: "Chat with Your Favorite Streamer",
                subtitle: "Personal connection & exclusive content",
                description: "Connect personally with top models, streamers, and influencers; build genuine relationships beyond social media.",
                features: ["Exclusive personal content", "Confirmed coaching", "Behind-the-scenes access", "Personalized content"]
              },
              {
                icon: "💪",
                title: "Practice with a Bodybuilder",
                subtitle: "Anytime professional workout advice",
                description: "Lift, pose, diet, and regimen with a world-class bodybuilder; learning the small secrets never posted about online.",
                features: ["Elite lifting techniques", "Custom diet insights", "Perfect posing breakdowns", "Upgraded pro secrets"]
              }
            ].map((useCase, index) => (
              <div key={index} className="glass-card glass-card-shimmer rounded-3xl p-8 smooth-hover hover:scale-105 border-purple-400/30 hover:border-purple-500/60 shadow-xl shadow-purple-200/40">
                <CardContent className="p-0 relative z-10">
                  <div className="text-center mb-6">
                    <div className="text-5xl mb-4">{useCase.icon}</div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">{useCase.title}</h3>
                    <p className="text-purple-600 font-semibold">{useCase.subtitle}</p>
                  </div>

                  <p className="text-gray-600 text-center mb-6">{useCase.description}</p>

                  <div className="space-y-2">
                    <p className="font-semibold text-gray-900 text-center">⚡ What you get:</p>
                    <div className="grid grid-cols-2 gap-2">
                      {useCase.features.map((feature, fIndex) => (
                        <div key={fIndex} className="flex items-center space-x-2">
                          <Check className="w-4 h-4 text-green-500" />
                          <span className="text-sm text-gray-700">{feature}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </div>
            ))}
          </div>

          {/* Stats */}
          <div className="flex justify-center items-center space-x-16 mb-16">
            <div className="text-center">
              <div className="relative">
                <div className="w-24 h-24 bg-gradient-to-br from-purple-400 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4 transform rotate-12">
                  <span className="text-white font-bold text-2xl">2.5</span>
                </div>
                <div className="absolute -top-2 -right-2">
                  <div className="w-8 h-8 bg-yellow-400 rounded-full"></div>
                </div>
              </div>
              <p className="font-bold text-gray-900">Average Response</p>
              <p className="text-gray-600">Time</p>
            </div>

            <div className="text-center">
              <div className="relative">
                <div className="w-24 h-24 bg-gradient-to-br from-purple-400 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-white font-bold text-2xl">98</span>
                </div>
                <div className="absolute -top-2 -right-2">
                  <div className="w-8 h-8 bg-purple-400 rounded-full"></div>
                </div>
              </div>
              <p className="font-bold text-gray-900">Fan Satisfaction</p>
              <p className="text-gray-600">Rate</p>
            </div>

            <div className="text-center">
              <div className="relative">
                <div className="w-24 h-24 bg-gradient-to-br from-purple-400 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4 transform -rotate-12">
                  <span className="text-white font-bold text-2xl">0</span>
                </div>
                <div className="absolute -top-2 -right-2">
                  <div className="w-8 h-8 bg-green-400 rounded-full"></div>
                </div>
              </div>
              <p className="font-bold text-gray-900">Algorithm</p>
              <p className="text-gray-600">Interference</p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <div className="inline-flex items-center space-x-2 mb-4">
              <Star className="w-5 h-5 text-yellow-400" />
              <span className="text-purple-600 font-medium">Choose your perfect plan</span>
            </div>
            <h2 className="text-4xl font-bold text-gray-900 mb-4">Simple, transparent pricing</h2>
            <p className="text-xl text-gray-600">
              Choose the plan that best fits your needs. All plans include access to our platform features.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {[
              {
                name: "Explore",
                price: "$25",
                description: "Explore Friendsly by chatting with any of our creators for up to 5 minutes per month!",
                features: ["15 minutes per session", "Extended video chat"],
                buttonText: "Connect Now",
                popular: false
              },
              {
                name: "Engage",
                price: "$60",
                description: "Explore Friendsly by chatting with any of our creators for up to 5 minutes per month!",
                features: ["15 minutes per session", "Extended video chat"],
                buttonText: "Connect Now",
                popular: true
              },
              {
                name: "Befriend",
                price: "$90",
                description: "Explore Friendsly by chatting with any of our creators for up to 5 minutes per month!",
                features: ["15 minutes per session", "Extended video chat"],
                buttonText: "Connect Now",
                popular: false
              }
            ].map((plan, index) => (
              <Card key={index} className={`relative ${plan.popular ? 'ring-2 ring-purple-500 shadow-xl' : 'shadow-lg'} border-0`}>
                {plan.popular && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                    <div className="bg-purple-500 text-white px-6 py-2 rounded-full text-sm font-medium">
                      Most Popular
                    </div>
                  </div>
                )}
                
                <CardContent className="p-8 text-center">
                  <h3 className="text-2xl font-bold text-gray-900 mb-4">{plan.name}</h3>
                  <div className="mb-6">
                    <span className="text-4xl font-bold text-gray-900">{plan.price}</span>
                    <span className="text-gray-600">/mo</span>
                  </div>
                  
                  <p className="text-gray-600 mb-8">{plan.description}</p>
                  
                  <div className="space-y-4 mb-8">
                    {plan.features.map((feature, fIndex) => (
                      <div key={fIndex} className="flex items-center justify-center space-x-3">
                        <Clock className="w-5 h-5 text-purple-500" />
                        <span className="text-gray-700">{feature}</span>
                      </div>
                    ))}
                  </div>
                  
                  <Button 
                    className={`w-full ${plan.popular ? 'bg-purple-600 hover:bg-purple-700' : 'bg-gray-100 hover:bg-gray-200 text-gray-900'}`}
                    onClick={onGetStarted}
                  >
                    {plan.buttonText} <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Waitlist Section */}
      <section id="waitlist" className="py-20 relative z-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="glass-card glass-card-shimmer rounded-[3rem] p-12 border-purple-400/40 shadow-2xl shadow-purple-300/50">
            <div className="mb-8 relative z-10">
              <div className="inline-flex items-center justify-center w-28 h-28 mb-8 glass-card-light rounded-3xl shadow-xl shadow-purple-300/50">
                <div className="text-7xl font-bold text-gradient">
                  F
                </div>
              </div>
              <h2 className="text-5xl font-bold text-gray-900 mb-4">Join the <span className="text-gradient">Waitlist</span></h2>
              <p className="text-xl text-gray-700 mb-2">
                Be among the first to experience direct connections with your favorite
              </p>
              <p className="text-xl text-gray-700 mb-8">
                celebrities, as well as <strong className="text-gradient-purple">10 free minutes</strong> with your <strong className="text-gradient-purple">first purchase</strong>. Sign up now and get early access when we launch.
              </p>
            </div>

            <form onSubmit={handleJoinWaitlist} className="max-w-md mx-auto relative z-10">
              <div className="flex flex-col sm:flex-row gap-4">
                <Input
                  type="email"
                  placeholder="Your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="flex-1 rounded-full px-6 py-3 text-gray-800 placeholder-gray-500"
                />
                <Button 
                  type="submit"
                  className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white rounded-full px-8 py-3 font-semibold shadow-xl shadow-purple-500/50 smooth-hover transform hover:scale-105 border-0"
                >
                  Join Waitlist <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </form>

            <div className="flex items-center justify-center space-x-8 mt-12 text-purple-700 relative z-10">
              <div className="flex items-center space-x-2">
                <Heart className="w-5 h-5" />
                <span className="font-medium">Early Access</span>
              </div>
              <div className="flex items-center space-x-2">
                <Star className="w-5 h-5 fill-purple-500" />
                <span className="font-medium">10 Minutes of Free Credits</span>
              </div>
              <div className="flex items-center space-x-2">
                <Check className="w-5 h-5" />
                <span className="font-medium">No Spam</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 py-12 glass-card-light border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <div className="text-2xl font-bold mb-4 text-gradient-purple">
                friendsly
              </div>
              <p className="text-gray-600">
                Connect with your favorite creators through live video sessions.
              </p>
            </div>
            
            <div>
              <h3 className="font-semibold mb-4 text-gray-900">Platform</h3>
              <div className="space-y-2 text-gray-600">
                <p className="hover:text-purple-600 cursor-pointer smooth-transition">For Creators</p>
                <p className="hover:text-purple-600 cursor-pointer smooth-transition">For Fans</p>
                <p className="hover:text-purple-600 cursor-pointer smooth-transition">How it Works</p>
              </div>
            </div>
            
            <div>
              <h3 className="font-semibold mb-4 text-gray-900">Support</h3>
              <div className="space-y-2 text-gray-600">
                <p className="hover:text-purple-600 cursor-pointer smooth-transition">Help Center</p>
                <p className="hover:text-purple-600 cursor-pointer smooth-transition">Safety</p>
                <p className="hover:text-purple-600 cursor-pointer smooth-transition">Community Guidelines</p>
              </div>
            </div>
            
            <div>
              <h3 className="font-semibold mb-4 text-gray-900">Company</h3>
              <div className="space-y-2 text-gray-600">
                <p className="hover:text-purple-600 cursor-pointer smooth-transition">About</p>
                <p className="hover:text-purple-600 cursor-pointer smooth-transition">Privacy</p>
                <p className="hover:text-purple-600 cursor-pointer smooth-transition">Terms</p>
              </div>
            </div>
          </div>
          
          <div className="border-t border-purple-200/50 mt-12 pt-8 text-center text-gray-500">
            <p>&copy; 2025 Friendsly. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
