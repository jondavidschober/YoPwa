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

  // Get random bright colors for friend rows  
  const getColorForFriend = (index: number) => {
    const colors = [
      'bg-gradient-to-r from-green-400 to-green-500',
      'bg-gradient-to-r from-blue-400 to-blue-500', 
      'bg-gradient-to-r from-purple-400 to-purple-500',
      'bg-gradient-to-r from-pink-400 to-pink-500',
      'bg-gradient-to-r from-yellow-400 to-yellow-500',
      'bg-gradient-to-r from-red-400 to-red-500',
      'bg-gradient-to-r from-indigo-400 to-indigo-500',
      'bg-gradient-to-r from-teal-400 to-teal-500',
      'bg-gradient-to-r from-orange-400 to-orange-500'
    ];
    return colors[index % colors.length];
  };

  return (
    <div className="min-h-screen bg-purple-600 relative overflow-hidden">
      {/* Header with Yo logo */}
      <div className="text-center py-8 px-4">
        <h1 className="text-8xl font-black text-white mb-2 tracking-wider">Yo</h1>
        <p className="text-white/80 text-lg font-medium">It's that simple.</p>
        
        {notificationPermission !== 'granted' && (
          <div className="mt-6">
            <Button 
              className="bg-white/20 backdrop-blur text-white border border-white/30 hover:bg-white/30 rounded-full px-6 py-2"
              onClick={async () => {
                const permission = await Notification.requestPermission();
                setNotificationPermission(permission);
              }}
            >
              Enable notifications
            </Button>
          </div>
        )}
      </div>

      {/* Friends List - Simple colorful rows */}
      <div className="flex-1 px-4 pb-20">
        {friends.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-white/70 text-lg mb-6">Add friends to start sending Yos</p>
            <Button 
              className="bg-white/20 backdrop-blur text-white border border-white/30 hover:bg-white/30 rounded-full px-8 py-3 text-lg font-semibold"
              onClick={() => setIsAddFriendOpen(true)}
            >
              Add Friend
            </Button>
            
            <Dialog open={isAddFriendOpen} onOpenChange={setIsAddFriendOpen}>
              <DialogContent className="max-w-sm rounded-3xl bg-white">
                <DialogHeader>
                  <DialogTitle className="text-2xl font-bold text-gray-800 text-center">Add Friend</DialogTitle>
                  <p className="text-gray-600 text-sm text-center">Enter email to add a friend</p>
                </DialogHeader>
                <div className="space-y-4">
                  <Input
                    type="email"
                    placeholder="friend@example.com"
                    value={friendEmail}
                    onChange={(e) => setFriendEmail(e.target.value)}
                    className="px-4 py-3 border border-gray-200 rounded-2xl text-lg"
                    onKeyPress={(e) => e.key === 'Enter' && friendEmail && addFriendMutation.mutate(friendEmail)}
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
                      className="flex-1 py-3 bg-purple-600 text-white rounded-2xl hover:bg-purple-700"
                      onClick={() => addFriendMutation.mutate(friendEmail)}
                      disabled={!friendEmail || addFriendMutation.isPending}
                    >
                      {addFriendMutation.isPending ? "Adding..." : "Add"}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        ) : (
          <div className="space-y-1">
            {friends.map((friendship, index) => (
              <button
                key={friendship.id}
                onClick={() => handleFriendYoClick(friendship.friendId)}
                disabled={sendYoMutation.isPending}
                className={`
                  w-full ${getColorForFriend(index)} 
                  py-6 px-6 text-left
                  hover:scale-[1.02] active:scale-[0.98] 
                  transition-all duration-200 
                  shadow-lg hover:shadow-xl
                  ${sendYoMutation.isPending ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
                `}
              >
                <div className="flex items-center justify-between">
                  <span className="text-white font-bold text-xl tracking-wider uppercase">
                    {friendship.friend.firstName || friendship.friend.email?.split('@')[0] || 'Friend'}
                  </span>
                  <div className="text-white/80 text-sm font-medium">
                    TAP TO YO
                  </div>
                </div>
              </button>
            ))}
            
            {/* Add Friend Button at bottom of list */}
            <button
              onClick={() => setIsAddFriendOpen(true)}
              className="w-full bg-white/20 backdrop-blur border-2 border-white/30 border-dashed py-6 px-6 text-center hover:bg-white/30 transition-all duration-200"
            >
              <span className="text-white font-bold text-lg tracking-wider">+ ADD FRIEND</span>
            </button>
            
            <Dialog open={isAddFriendOpen} onOpenChange={setIsAddFriendOpen}>
              <DialogContent className="max-w-sm rounded-3xl bg-white">
                <DialogHeader>
                  <DialogTitle className="text-2xl font-bold text-gray-800 text-center">Add Friend</DialogTitle>
                  <p className="text-gray-600 text-sm text-center">Enter email to add a friend</p>
                </DialogHeader>
                <div className="space-y-4">
                  <Input
                    type="email"
                    placeholder="friend@example.com"
                    value={friendEmail}
                    onChange={(e) => setFriendEmail(e.target.value)}
                    className="px-4 py-3 border border-gray-200 rounded-2xl text-lg"
                    onKeyPress={(e) => e.key === 'Enter' && friendEmail && addFriendMutation.mutate(friendEmail)}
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
                      className="flex-1 py-3 bg-purple-600 text-white rounded-2xl hover:bg-purple-700"
                      onClick={() => addFriendMutation.mutate(friendEmail)}
                      disabled={!friendEmail || addFriendMutation.isPending}
                    >
                      {addFriendMutation.isPending ? "Adding..." : "Add"}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        )}
      </div>

      {/* Simple menu bar at bottom */}
      <div className="fixed bottom-0 left-0 right-0 bg-black/20 backdrop-blur border-t border-white/20">
        <div className="flex items-center justify-center py-3">
          <Button 
            variant="ghost" 
            className="text-white/70 hover:text-white hover:bg-white/10 px-6 py-2 rounded-full"
            onClick={async () => {
              await apiRequest('POST', '/api/auth/logout');
              window.location.reload();
            }}
          >
            Logout
          </Button>
        </div>
      </div>
    </div>
  );
}
