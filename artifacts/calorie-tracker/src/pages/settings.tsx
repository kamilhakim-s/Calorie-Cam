import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Loader2, Target } from "lucide-react";
import { useGetGoal, getGetGoalQueryKey, useSetGoal } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

const goalSchema = z.object({
  dailyCalories: z.coerce.number().min(500, "Goal must be at least 500").max(10000, "Goal must be realistic"),
});

type GoalFormValues = z.infer<typeof goalSchema>;

export default function Settings() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const { data: goal, isLoading } = useGetGoal({
    query: { queryKey: getGetGoalQueryKey() }
  });
  
  const setGoalMutation = useSetGoal();

  const form = useForm<GoalFormValues>({
    resolver: zodResolver(goalSchema),
    defaultValues: {
      dailyCalories: 2000,
    },
  });

  useEffect(() => {
    if (goal) {
      form.reset({ dailyCalories: goal.dailyCalories });
    }
  }, [goal, form]);

  const onSubmit = (data: GoalFormValues) => {
    setGoalMutation.mutate(
      { data },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetGoalQueryKey() });
          toast({ title: "Daily goal updated" });
        },
        onError: () => {
          toast({ title: "Failed to update goal", variant: "destructive" });
        }
      }
    );
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">Manage your app preferences</p>
      </header>

      <Card className="border-none shadow-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="w-5 h-5 text-primary" />
            Daily Calorie Goal
          </CardTitle>
          <CardDescription>
            Set your target daily calorie intake. We recommend consulting with a healthcare professional for personalized advice.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : (
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="dailyCalories"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Target Calories (kcal)</FormLabel>
                      <FormControl>
                        <Input type="number" placeholder="2000" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button 
                  type="submit" 
                  disabled={setGoalMutation.isPending || !form.formState.isDirty}
                >
                  {setGoalMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                  Save Goal
                </Button>
              </form>
            </Form>
          )}
        </CardContent>
      </Card>
      
      <div className="text-center mt-12 text-sm text-muted-foreground">
        <p>Calorie Tracker v1.0</p>
        <p>Built with ❤️</p>
      </div>
    </div>
  );
}
