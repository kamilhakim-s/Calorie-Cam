import { useState, useRef } from "react";
import { format } from "date-fns";
import { useLocation } from "wouter";
import { Camera, Image as ImageIcon, Loader2, Sparkles, Plus } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useCreateEntry, useAnalyzeMeal, getListEntriesQueryKey, getGetDailySummaryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";

const formSchema = z.object({
  name: z.string().min(1, "Name is required"),
  calories: z.coerce.number().min(1, "Calories must be positive"),
  mealType: z.enum(["breakfast", "lunch", "dinner", "snack"]),
  date: z.string(),
});

type FormValues = z.infer<typeof formSchema>;

export default function AddEntry() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  const createEntry = useCreateEntry();
  const analyzeMeal = useAnalyzeMeal();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      calories: 0,
      mealType: "lunch",
      date: format(new Date(), "yyyy-MM-dd"),
    },
  });

  const onSubmit = (data: FormValues) => {
    createEntry.mutate(
      {
        data: {
          ...data,
          imageUrl: photoUrl,
        }
      },
      {
        onSuccess: () => {
          toast({ title: "Meal logged successfully! 🎉" });
          queryClient.invalidateQueries({ queryKey: getListEntriesQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetDailySummaryQueryKey() });
          setLocation("/");
        },
        onError: () => {
          toast({ title: "Failed to log meal", variant: "destructive" });
        }
      }
    );
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Create object URL for preview
    const url = URL.createObjectURL(file);
    setPhotoUrl(url);
    setIsAnalyzing(true);

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64String = event.target?.result as string;
      // Extract base64 without the data URL prefix
      const base64Data = base64String.split(",")[1];

      analyzeMeal.mutate(
        {
          data: {
            imageBase64: base64Data,
            mimeType: file.type,
          }
        },
        {
          onSuccess: (data) => {
            setIsAnalyzing(false);
            toast({ title: "Meal analyzed successfully!" });
            
            // Auto-fill form
            form.setValue("name", data.mealName);
            form.setValue("calories", data.estimatedCalories);
            
            // Guess meal type based on time
            const hour = new Date().getHours();
            if (hour < 11) form.setValue("mealType", "breakfast");
            else if (hour < 16) form.setValue("mealType", "lunch");
            else if (hour < 21) form.setValue("mealType", "dinner");
            else form.setValue("mealType", "snack");
          },
          onError: () => {
            setIsAnalyzing(false);
            toast({ title: "Could not analyze photo. Please enter manually.", variant: "destructive" });
          }
        }
      );
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6 max-w-xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Log a Meal</h1>
        <p className="text-muted-foreground">What did you have?</p>
      </div>

      <Tabs defaultValue="photo" className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-6">
          <TabsTrigger value="photo" className="flex items-center gap-2">
            <Camera className="w-4 h-4" /> AI Photo Log
          </TabsTrigger>
          <TabsTrigger value="manual" className="flex items-center gap-2">
            <Plus className="w-4 h-4" /> Manual Log
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="photo" className="space-y-6">
          <Card className="border-dashed overflow-hidden">
            <CardContent className="p-0">
              <input
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                ref={fileInputRef}
                onChange={handlePhotoUpload}
              />
              
              {photoUrl ? (
                <div className="relative aspect-square sm:aspect-video w-full">
                  <img src={photoUrl} alt="Meal preview" className="w-full h-full object-cover" />
                  
                  {isAnalyzing && (
                    <div className="absolute inset-0 bg-background/80 backdrop-blur-sm flex flex-col items-center justify-center gap-4">
                      <div className="relative">
                        <div className="w-16 h-16 border-4 border-primary/30 rounded-full animate-spin border-t-primary" />
                        <Sparkles className="w-6 h-6 text-primary absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 animate-pulse" />
                      </div>
                      <p className="font-medium text-lg text-primary animate-pulse">Analyzing your meal...</p>
                    </div>
                  )}
                  
                  {!isAnalyzing && (
                    <div className="absolute bottom-4 right-4 space-x-2">
                      <Button size="sm" variant="secondary" onClick={() => fileInputRef.current?.click()}>
                        Retake
                      </Button>
                    </div>
                  )}
                </div>
              ) : (
                <div 
                  className="flex flex-col items-center justify-center py-16 px-4 text-center cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                    <Camera className="w-8 h-8 text-primary" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">Snap a photo</h3>
                  <p className="text-muted-foreground max-w-sm mb-6">
                    Take a picture of your food and let our AI estimate the calories and ingredients automatically.
                  </p>
                  <Button variant="secondary" className="pointer-events-none">
                    Open Camera
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Show form when photo is taken, even if analyzing (to let them see it fill) */}
          {(photoUrl || !isAnalyzing) && (
            <div className={`transition-all duration-500 ${photoUrl ? 'opacity-100' : 'opacity-0 h-0 overflow-hidden'}`}>
              <Card>
                <CardHeader>
                  <CardTitle>Verify Details</CardTitle>
                  <CardDescription>Review the AI estimates and adjust if needed.</CardDescription>
                </CardHeader>
                <CardContent>
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                      <FormField
                        control={form.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Meal Name</FormLabel>
                            <FormControl>
                              <Input placeholder="e.g. Avocado Toast" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="calories"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Calories</FormLabel>
                              <FormControl>
                                <Input type="number" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={form.control}
                          name="mealType"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Type</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select type" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="breakfast">Breakfast</SelectItem>
                                  <SelectItem value="lunch">Lunch</SelectItem>
                                  <SelectItem value="dinner">Dinner</SelectItem>
                                  <SelectItem value="snack">Snack</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      
                      <Button type="submit" className="w-full" disabled={createEntry.isPending || isAnalyzing}>
                        {createEntry.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                        Save Meal
                      </Button>
                    </form>
                  </Form>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>
        
        <TabsContent value="manual">
          <Card>
            <CardHeader>
              <CardTitle>Manual Entry</CardTitle>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>What did you eat?</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. Grilled Chicken Salad" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="calories"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Calories (kcal)</FormLabel>
                        <FormControl>
                          <Input type="number" placeholder="450" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="mealType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Meal Type</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="breakfast">Breakfast</SelectItem>
                            <SelectItem value="lunch">Lunch</SelectItem>
                            <SelectItem value="dinner">Dinner</SelectItem>
                            <SelectItem value="snack">Snack</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="date"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Date</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <Button type="submit" className="w-full" size="lg" disabled={createEntry.isPending}>
                    {createEntry.isPending ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : null}
                    Log Meal
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
