'use client';

import { signInWithGoogle } from "@/lib/firebase";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { ensureCurrentWeek, getTemplateWeek, saveTemplateWeek } from "@/lib/weekManager";

export default function SignInCard(){
    const [loading, setLoading] = useState(false);
  const Router = useRouter();
  const handleSignIn = async () => {
    setLoading(true);
    try {
      const user = await signInWithGoogle();
      console.log("Signed in user:", user);
        const existingTemplate = await getTemplateWeek(user.uid);

        // if no template found, create one automatically
        if (!existingTemplate) {
          await saveTemplateWeek(user.uid, {
            days: {
              monday: [],
              tuesday: [],
              wednesday: [],
              thursday: [],
              friday: [],
              saturday: [],
              sunday: [],
            },
            createdAt: new Date(),
            completedPercent: 0,
          });
          console.log("✅ Default templateWeek created for new user");
        }


        await ensureCurrentWeek(user.uid);
        Router.push("/dashboard");
    } catch (error) {
      console.error("Error during sign-in:", error);
    } finally {
      setLoading(false);
    }
  }
    return(
        <Card className="w-full max-w-md h-[70vh] p-8 bg-white/80 backdrop-blur-md border-none text-black shadow-xl flex flex-col">
    <div className=" flex-col items-center justify-center ">
      <CardHeader className="p-0 mb-2">
        <CardTitle className="font-extralight text-7xl text-center text-[#565bbf]" >
          Habit Tracker
        </CardTitle>
      </CardHeader>

      <CardContent className="p-0 text-center text-2xl text-[#4a87b6]">
        Sign in to start building your weekly routine.
      </CardContent>
    </div>

    <CardFooter className="mt-auto">
      <Button
        onClick={handleSignIn}
        className="py-8 text-2xl bg-[#7b93e8] text-black hover:bg-[#7b93e8]/80 w-full hover:cursor-pointer shadow-xs"
      >
        {loading?"Loading....":"Continue with Google"}
      </Button>
    </CardFooter>
  </Card>
    )
}