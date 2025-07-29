import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Landing() {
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
          
          <Button 
            className="w-full bg-yo-purple hover:bg-yo-purple/90 text-white font-bold py-3 rounded-2xl"
            onClick={() => window.location.href = '/api/login'}
          >
            Get Started
          </Button>
          
          <p className="text-xs text-center text-yo-gray">
            By continuing, you agree to our Terms of Service
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
