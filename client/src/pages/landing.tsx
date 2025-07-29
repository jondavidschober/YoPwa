import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

export default function Landing() {
  const [email, setEmail] = useState("");
  const { toast } = useToast();

  const loginMutation = useMutation({
    mutationFn: async (email: string) => {
      await apiRequest('POST', '/api/auth/demo-login', { email });
    },
    onSuccess: () => {
      toast({
        title: "Welcome to Yo!",
        description: "You're now logged in and ready to send Yos!",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      window.location.reload();
    },
    onError: (error) => {
      toast({
        title: "Login failed",
        description: error.message || "Please try again",
        variant: "destructive",
      });
    },
  });

  const handleLogin = () => {
    if (!email) {
      toast({
        title: "Email required",
        description: "Please enter your email to continue",
        variant: "destructive",
      });
      return;
    }
    loginMutation.mutate(email);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-yo-purple to-yo-blue flex items-center justify-center p-4">
      <Card className="w-full max-w-md mx-auto">
        <CardHeader className="text-center">
          <div className="w-20 h-20 bg-yo-purple rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-white font-black text-3xl">Y</span>
          </div>
          <CardTitle className="text-4xl font-black text-yo-purple">Yo</CardTitle>
          <p className="text-yo-gray">The simplest way to stay in touch</p>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="text-center space-y-4">
            <p className="text-sm text-yo-gray">
              Send a simple "Yo" to your friends and let them know you're thinking of them.
            </p>
            <div className="space-y-2">
              <div className="flex items-center space-x-2 text-sm text-yo-gray">
                <div className="w-2 h-2 bg-yo-green rounded-full"></div>
                <span>Send instant Yos</span>
              </div>
              <div className="flex items-center space-x-2 text-sm text-yo-gray">
                <div className="w-2 h-2 bg-yo-pink rounded-full"></div>
                <span>Connect with friends</span>
              </div>
              <div className="flex items-center space-x-2 text-sm text-yo-gray">
                <div className="w-2 h-2 bg-yo-orange rounded-full"></div>
                <span>Real-time notifications</span>
              </div>
            </div>
          </div>
          
          <div className="space-y-4">
            <Input
              type="email"
              placeholder="Enter your email to get started"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="px-4 py-3 border border-gray-200 rounded-2xl"
              onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
            />
            
            <Button 
              className="w-full bg-yo-purple hover:bg-yo-purple/90 text-white font-bold py-3 rounded-2xl"
              onClick={handleLogin}
              disabled={loginMutation.isPending}
            >
              {loginMutation.isPending ? "Getting Started..." : "Get Started"}
            </Button>
          </div>
          
          <p className="text-xs text-center text-yo-gray">
            Demo mode - Just enter any email to try the app!
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
