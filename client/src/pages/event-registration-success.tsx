import { CheckCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

export default function EventRegistrationSuccessPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <Card className="max-w-md w-full">
        <CardContent className="pt-6 text-center space-y-6">
          <CheckCircle className="h-16 w-16 text-green-500 mx-auto" data-testid="icon-success" />
          <div>
            <h2 className="text-2xl font-bold mb-2">Registration Complete!</h2>
            <p className="text-muted-foreground">
              Your payment has been processed and your registration is confirmed.
            </p>
          </div>
          <p className="text-sm text-muted-foreground">
            A confirmation email with your QR code has been sent to your email address.
          </p>
          <Link href="/">
            <Button className="w-full" data-testid="button-home">
              Return to Home
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
