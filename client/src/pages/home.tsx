import { useEffect, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Bell, Plus, Users, Activity, User } from "lucide-react";
import type { User as UserType, Friendship, YoMessage } from "@shared/schema";

export default function Home() {
  const { user, isLoading } = useAuth();
  const { toast } = useToast();
  const [isAddFriendOpen, setIsAddFriendOpen] = useState(false);
  const [friendEmail, setFriendEmail] = useState("");
  const [activeTab, setActiveTab] = useState("home");
  const [ws, setWs] = useState<WebSocket | null>(null);
  const [notificationPermission, setNotificationPermission] = useState(Notification.permission);

  // Redirect if not authenticated
  useEffect(() => {
    if (!isLoading && !user) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [user, isLoading, toast]);

  // Request notification permission on mount
  useEffect(() => {
    const requestNotificationPermission = async () => {
      if ('Notification' in window && 'serviceWorker' in navigator) {
        if (Notification.permission === 'default') {
          const permission = await Notification.requestPermission();
          setNotificationPermission(permission);
        }
        
        // Register service worker
        try {
          await navigator.serviceWorker.register('/sw.js');
          console.log('Service Worker registered');
        } catch (error) {
          console.error('Service Worker registration failed:', error);
        }
      }
    };
    
    requestNotificationPermission();
  }, []);

  // WebSocket connection
  useEffect(() => {
    if (!user) return;

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    const socket = new WebSocket(wsUrl);

    socket.onopen = () => {
      console.log("WebSocket connected");
      socket.send(JSON.stringify({ type: 'auth', userId: (user as UserType).id }));
    };

    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'yo_received') {
        const senderName = data.data.sender.firstName || 'Someone';
        
        // Show toast notification
        toast({
          title: "New Yo!",
          description: `${senderName} sent you a Yo!`,
        });
        
        // Show browser/PWA notification
        if (Notification.permission === 'granted') {
          try {
            const notification = new Notification('New Yo!', {
              body: `${senderName} sent you a Yo!`,
              icon: '/icon.svg',
              badge: '/icon.svg',
              vibrate: [100, 50, 100],
              tag: 'yo-notification',
              requireInteraction: false,
              silent: false
            });
            
            notification.onclick = () => {
              window.focus();
              notification.close();
            };
            
            // Auto close after 5 seconds
            setTimeout(() => notification.close(), 5000);
          } catch (error) {
            console.error('Failed to show notification:', error);
          }
        }
        
        // Refresh queries
        queryClient.invalidateQueries({ queryKey: ['/api/yos/recent'] });
        queryClient.invalidateQueries({ queryKey: ['/api/notifications/count'] });
        queryClient.invalidateQueries({ queryKey: ['/api/stats'] });
      }
    };

    socket.onclose = () => {
      console.log("WebSocket disconnected");
    };

    setWs(socket);

    return () => {
      socket.close();
    };
  }, [user, toast, notificationPermission]);

  // Queries
  const { data: friends = [] } = useQuery<(Friendship & { friend: UserType })[]>({
    queryKey: ['/api/friends'],
    enabled: !!user,
  });

  const { data: stats = { yosSent: 0, yosReceived: 0, friendsCount: 0 } } = useQuery<{
    yosSent: number;
    yosReceived: number;
    friendsCount: number;
  }>({
    queryKey: ['/api/stats'],
    enabled: !!user,
  });

  const { data: recentYos = [] } = useQuery<(YoMessage & { sender: UserType; recipient: UserType })[]>({
    queryKey: ['/api/yos/recent'],
    enabled: !!user,
  });

  const { data: notificationCount = { count: 0 } } = useQuery<{ count: number }>({
    queryKey: ['/api/notifications/count'],
    enabled: !!user,
  });

  // Mutations
  const broadcastYoMutation = useMutation({
    mutationFn: async () => {
      await apiRequest('POST', '/api/yos/broadcast');
    },
    onSuccess: () => {
      toast({
        title: "Yo sent!",
        description: "Your Yo has been sent to all friends!",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/stats'] });
      queryClient.invalidateQueries({ queryKey: ['/api/yos/recent'] });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to send Yo",
        variant: "destructive",
      });
    },
  });

  const sendYoMutation = useMutation({
    mutationFn: async (recipientId: string) => {
      await apiRequest('POST', '/api/yos', { recipientId });
    },
    onSuccess: () => {
      toast({
        title: "Yo sent!",
        description: "Your Yo has been sent!",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/stats'] });
      queryClient.invalidateQueries({ queryKey: ['/api/yos/recent'] });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to send Yo",
        variant: "destructive",
      });
    },
  });

  const addFriendMutation = useMutation({
    mutationFn: async (email: string) => {
      await apiRequest('POST', '/api/friends', { email });
    },
    onSuccess: () => {
      toast({
        title: "Friend added!",
        description: "Friend request sent successfully!",
      });
      setIsAddFriendOpen(false);
      setFriendEmail("");
      queryClient.invalidateQueries({ queryKey: ['/api/friends'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats'] });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: error.message || "Failed to add friend",
        variant: "destructive",
      });
    },
  });

  if (isLoading || !user) {
    return (
      <div className="min-h-screen bg-yo-light flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-yo-purple"></div>
      </div>
    );
  }

  const handleMainYoClick = () => {
    broadcastYoMutation.mutate();
  };

  const handleFriendYoClick = (friendId: string) => {
    sendYoMutation.mutate(friendId);
  };

  const formatTimeAgo = (date: string) => {
    const now = new Date();
    const past = new Date(date);
    const diffInMinutes = Math.floor((now.getTime() - past.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return "Just now";
    if (diffInMinutes < 60) return `${diffInMinutes} minutes ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)} hours ago`;
    return `${Math.floor(diffInMinutes / 1440)} days ago`;
  };

  return (
    <div className="min-h-screen bg-yo-light font-inter">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-100 sticky top-0 z-40">
        <div className="max-w-md mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-yo-purple rounded-full flex items-center justify-center">
                <span className="text-white font-bold text-sm">Y</span>
              </div>
              <h1 className="text-2xl font-black text-yo-purple">Yo</h1>
            </div>
            <div className="flex items-center space-x-2">
              <Button 
                variant="ghost" 
                size="sm" 
                className="relative p-2"
                onClick={async () => {
                  if (notificationPermission === 'default') {
                    const permission = await Notification.requestPermission();
                    setNotificationPermission(permission);
                  }
                }}
              >
                <Bell className={`h-5 w-5 ${notificationPermission === 'granted' ? 'text-yo-green' : 'text-yo-gray'}`} />
                {notificationCount.count > 0 && (
                  <Badge className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 bg-yo-pink text-white text-xs flex items-center justify-center">
                    {notificationCount.count}
                  </Badge>
                )}
              </Button>
              <div className="w-8 h-8 rounded-full overflow-hidden border-2 border-yo-purple bg-yo-purple">
                {(user as UserType).profileImageUrl ? (
                  <img 
                    src={(user as UserType).profileImageUrl!} 
                    alt="Profile" 
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-white font-bold text-sm">
                    {(user as UserType).firstName?.[0] || (user as UserType).email?.[0] || 'U'}
                  </div>
                )}
              </div>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={async () => {
                  await apiRequest('POST', '/api/auth/logout');
                  window.location.reload();
                }}
                className="text-yo-gray hover:text-yo-purple"
              >
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-md mx-auto px-4 pb-20">
        {activeTab === "home" && (
          <>
            {/* Welcome Section */}
            <section className="py-8 text-center">
              <div className="mb-8">
                <h2 className="text-4xl font-black text-yo-dark mb-2">Ready to Yo?</h2>
                <p className="text-yo-gray">Tap to send a Yo to your friends</p>
                {notificationPermission !== 'granted' && (
                  <div className="mt-4 p-3 bg-yo-orange/10 rounded-xl">
                    <p className="text-sm text-yo-orange font-medium mb-2">🔔 Enable notifications for the best experience!</p>
                    <Button 
                      size="sm" 
                      className="bg-yo-orange text-white hover:bg-yo-orange/90"
                      onClick={async () => {
                        const permission = await Notification.requestPermission();
                        setNotificationPermission(permission);
                      }}
                    >
                      Enable Notifications
                    </Button>
                  </div>
                )}
              </div>
              
              {/* Main Yo Button */}
              <div className="mb-8">
                <Button
                  className="w-48 h-48 bg-gradient-to-br from-yo-purple to-yo-blue rounded-full shadow-2xl text-white font-black text-5xl hover:shadow-3xl transition-all duration-300 mx-auto hover:scale-105"
                  onClick={handleMainYoClick}
                  disabled={broadcastYoMutation.isPending}
                >
                  {broadcastYoMutation.isPending ? "..." : "Yo"}
                </Button>
              </div>
              
              {/* Quick Stats */}
              <div className="grid grid-cols-3 gap-4 mb-8">
                <Card className="p-4 text-center">
                  <div className="text-2xl font-black text-yo-purple">{stats.yosSent}</div>
                  <div className="text-xs text-yo-gray">Yos Sent</div>
                </Card>
                <Card className="p-4 text-center">
                  <div className="text-2xl font-black text-yo-pink">{stats.yosReceived}</div>
                  <div className="text-xs text-yo-gray">Yos Received</div>
                </Card>
                <Card className="p-4 text-center">
                  <div className="text-2xl font-black text-yo-green">{stats.friendsCount}</div>
                  <div className="text-xs text-yo-gray">Friends</div>
                </Card>
              </div>
            </section>

            {/* Friends Section */}
            <section>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-yo-dark">Friends</h3>
                <Dialog open={isAddFriendOpen} onOpenChange={setIsAddFriendOpen}>
                  <DialogTrigger asChild>
                    <Button className="bg-yo-purple text-white px-4 py-2 rounded-xl font-medium text-sm">
                      <Plus className="h-4 w-4 mr-2" />
                      Add Friend
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-sm rounded-3xl">
                    <DialogHeader>
                      <DialogTitle className="text-2xl font-bold text-yo-dark text-center">Add Friend</DialogTitle>
                      <p className="text-yo-gray text-sm text-center">Enter email to send a friend request</p>
                    </DialogHeader>
                    <div className="space-y-4">
                      <Input
                        type="email"
                        placeholder="friend@example.com"
                        value={friendEmail}
                        onChange={(e) => setFriendEmail(e.target.value)}
                        className="px-4 py-3 border border-gray-200 rounded-2xl"
                      />
                      <div className="flex space-x-3">
                        <Button 
                          variant="outline" 
                          className="flex-1 py-3 rounded-2xl" 
                          onClick={() => setIsAddFriendOpen(false)}
                        >
                          Cancel
                        </Button>
                        <Button 
                          className="flex-1 py-3 bg-yo-purple text-white rounded-2xl"
                          onClick={() => addFriendMutation.mutate(friendEmail)}
                          disabled={!friendEmail || addFriendMutation.isPending}
                        >
                          {addFriendMutation.isPending ? "Adding..." : "Add Friend"}
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
              
              {/* Friends List */}
              <div className="space-y-3">
                {friends.length === 0 ? (
                  <Card className="p-6 text-center">
                    <p className="text-yo-gray">No friends yet. Add some friends to start sending Yos!</p>
                  </Card>
                ) : (
                  friends.map((friendship) => (
                    <Card key={friendship.id} className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="relative">
                            <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-yo-purple bg-yo-purple">
                              {friendship.friend.profileImageUrl ? (
                                <img 
                                  src={friendship.friend.profileImageUrl} 
                                  alt={friendship.friend.firstName || 'Friend'} 
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-white font-bold">
                                  {friendship.friend.firstName?.[0] || friendship.friend.email?.[0] || 'F'}
                                </div>
                              )}
                            </div>
                            <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-yo-green rounded-full border-2 border-white"></div>
                          </div>
                          <div>
                            <p className="font-semibold text-yo-dark">
                              {friendship.friend.firstName 
                                ? `${friendship.friend.firstName} ${friendship.friend.lastName || ''}`.trim()
                                : friendship.friend.email
                              }
                            </p>
                            <p className="text-xs text-yo-gray">
                              Friends since {new Date(friendship.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <Button 
                          className="bg-yo-purple text-white px-4 py-2 rounded-xl font-bold text-sm hover:bg-yo-purple/90"
                          onClick={() => handleFriendYoClick(friendship.friendId)}
                          disabled={sendYoMutation.isPending}
                        >
                          Yo
                        </Button>
                      </div>
                    </Card>
                  ))
                )}
              </div>
            </section>

            {/* Recent Activity */}
            <section className="mt-8">
              <h3 className="text-xl font-bold text-yo-dark mb-4">Recent Activity</h3>
              <div className="space-y-3">
                {recentYos.length === 0 ? (
                  <Card className="p-6 text-center">
                    <p className="text-yo-gray">No activity yet. Send your first Yo!</p>
                  </Card>
                ) : (
                  recentYos.map((yo) => (
                    <Card key={yo.id} className="p-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 rounded-full overflow-hidden bg-yo-purple">
                          {yo.sender.profileImageUrl ? (
                            <img 
                              src={yo.sender.profileImageUrl} 
                              alt={yo.sender.firstName || 'User'} 
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-white font-bold text-xs">
                              {yo.sender.firstName?.[0] || yo.sender.email?.[0] || 'U'}
                            </div>
                          )}
                        </div>
                        <div className="flex-1">
                          <p className="text-sm">
                            {yo.senderId === (user as UserType).id ? (
                              <>You sent <span className="font-semibold">{yo.recipient.firstName || yo.recipient.email}</span> a Yo</>
                            ) : (
                              <><span className="font-semibold">{yo.sender.firstName || yo.sender.email}</span> sent you a Yo</>
                            )}
                          </p>
                          <p className="text-xs text-yo-gray">{formatTimeAgo(yo.createdAt)}</p>
                        </div>
                        <div className={`font-bold ${yo.senderId === (user as UserType).id ? 'text-yo-gray' : 'text-yo-purple'}`}>
                          Yo
                        </div>
                      </div>
                    </Card>
                  ))
                )}
              </div>
            </section>
          </>
        )}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 z-30">
        <div className="max-w-md mx-auto px-4 py-2">
          <div className="flex items-center justify-around">
            <Button 
              variant="ghost" 
              className={`flex flex-col items-center space-y-1 py-2 px-4 ${activeTab === 'home' ? 'text-yo-purple' : 'text-yo-gray'}`}
              onClick={() => setActiveTab('home')}
            >
              <Activity className="w-5 h-5" />
              <span className="text-xs font-medium">Home</span>
            </Button>
            <Button 
              variant="ghost" 
              className={`flex flex-col items-center space-y-1 py-2 px-4 ${activeTab === 'friends' ? 'text-yo-purple' : 'text-yo-gray'}`}
              onClick={() => setActiveTab('friends')}
            >
              <Users className="w-5 h-5" />
              <span className="text-xs font-medium">Friends</span>
            </Button>
            <Button 
              variant="ghost" 
              className={`flex flex-col items-center space-y-1 py-2 px-4 ${activeTab === 'activity' ? 'text-yo-purple' : 'text-yo-gray'}`}
              onClick={() => setActiveTab('activity')}
            >
              <Bell className="w-5 h-5" />
              <span className="text-xs font-medium">Activity</span>
            </Button>
            <Button 
              variant="ghost" 
              className={`flex flex-col items-center space-y-1 py-2 px-4 ${activeTab === 'profile' ? 'text-yo-purple' : 'text-yo-gray'}`}
              onClick={() => setActiveTab('profile')}
            >
              <User className="w-5 h-5" />
              <span className="text-xs font-medium">Profile</span>
            </Button>
          </div>
        </div>
      </nav>
    </div>
  );
}
