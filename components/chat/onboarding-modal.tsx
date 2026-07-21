"use client";

import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Logo } from "@/components/ui/logo";
import { ShieldCheck, Copy, Check, Upload, AlertCircle, KeyRound } from "lucide-react";
import { SquircleClip } from "@/components/ui/SquircleClip";

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: string | HTMLElement,
        options: {
          sitekey: string;
          callback: (token: string) => void;
          "error-callback"?: () => void;
          theme?: "light" | "dark" | "auto";
        }
      ) => string;
      reset: () => void;
    };
  }
}

interface UserProfile {
  id: string;
  username: string;
  name: string;
  role: string;
  pfpUrl: string | null;
  bio: string | null;
  age?: number | null;
}

interface OnboardingModalProps {
  onComplete: (sessionToken: string, user: UserProfile) => void;
  defaultMode?: "login" | "signup-details" | "signup-username" | "signup-mnemonic" | "admin-login";
}

export function OnboardingModal({ onComplete, defaultMode = "login" }: OnboardingModalProps) {
  // Modes: "login" | "signup-details" | "signup-username" | "signup-mnemonic" | "admin-login"
  const [mode, setMode] = useState<"login" | "signup-details" | "signup-username" | "signup-mnemonic" | "admin-login">(defaultMode);
  
  // Basic Signup Fields
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [bio, setBio] = useState("");
  const [pfpUrl, setPfpUrl] = useState<string | null>(null);
  const [pfpFile, setPfpFile] = useState<File | null>(null);
  const [pfpPreviewUrl, setPfpPreviewUrl] = useState<string | null>(null);
  
  // Username Fields
  const [username, setUsername] = useState("");
  const [isUsernameChecking, setIsUsernameChecking] = useState(false);
  const [usernameStatus, setUsernameStatus] = useState<{ available: boolean; error?: string; suggestions?: string[] } | null>(null);
  
  // Auth Outputs
  const [generatedMnemonic, setGeneratedMnemonic] = useState("");
  const [loginMnemonic, setLoginMnemonic] = useState("");
  const [adminPassphrase, setAdminPassphrase] = useState("");
  const [sessionToken, setSessionToken] = useState("");
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  
  // Turnstile & Form State
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  
  const turnstileRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initialize Turnstile script and widget
  useEffect(() => {
    if (process.env.NODE_ENV === "development") {
      setTurnstileToken("mock-dev-token");
      return;
    }
    if (mode !== "signup-username") {
      setTurnstileToken(null);
      return;
    }

    const scriptId = "cf-turnstile-script";
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;
    
    const renderWidget = () => {
      if (window.turnstile && turnstileRef.current) {
        try {
          window.turnstile.render(turnstileRef.current, {
            sitekey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "1x00000000000000000000AA",
            callback: (token: string) => {
              setTurnstileToken(token);
            },
            "error-callback": () => {
              console.error("Turnstile verification failed");
              setErrorText("Bot verification failed. Refresh page and try again.");
            },
            theme: "dark"
          });
        } catch (e) {
          console.error("Failed to render Turnstile", e);
        }
      }
    };

    if (!script) {
      script = document.createElement("script");
      script.id = scriptId;
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onloadTurnstileCallback";
      script.async = true;
      script.defer = true;
      document.body.appendChild(script);
      
      (window as any).onloadTurnstileCallback = () => {
        renderWidget();
      };
    } else {
      if ((window as any).turnstile) {
        renderWidget();
      } else {
        const checkInterval = setInterval(() => {
          if ((window as any).turnstile) {
            clearInterval(checkInterval);
            renderWidget();
          }
        }, 100);
      }
    }

    return () => {
      delete (window as any).onloadTurnstileCallback;
    };
  }, [mode]);

  // Username validation checking (with debounce)
  useEffect(() => {
    if (mode !== "signup-username" || !username) {
      setUsernameStatus(null);
      return;
    }

    const delayDebounceFn = setTimeout(async () => {
      const clean = username.trim().toLowerCase().replace(/^@/, "");
      if (clean.length < 3) {
        setUsernameStatus({ available: false, error: "Must be at least 3 characters" });
        return;
      }
      setIsUsernameChecking(true);
      try {
        const res = await fetch(`/api/auth/check-username?username=${encodeURIComponent(clean)}`);
        const data = await res.json();
        if (data.available) {
          setUsernameStatus({ available: true });
        } else {
          setUsernameStatus({ 
            available: false, 
            error: data.error,
            suggestions: data.suggestions 
          });
        }
      } catch (err) {
        setUsernameStatus({ available: false, error: "Server check failed" });
      } finally {
        setIsUsernameChecking(false);
      }
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [username, mode]);

  // Handle PFP file selection and preview
  const handlePfpSelection = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPfpFile(file);
    const preview = URL.createObjectURL(file);
    setPfpPreviewUrl(preview);
  };

  // Perform Signup Submission
  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const isDev = process.env.NODE_ENV === "development";
    if (!isDev && !turnstileToken) {
      setErrorText("Please complete the Turnstile verification.");
      return;
    }

    setIsSubmitting(true);
    setErrorText(null);

    let uploadedPfpUrl = pfpUrl;

    // Upload PFP to ImageKit only on final submit
    if (pfpFile) {
      setErrorText("Uploading profile photo...");
      try {
        // 1. Fetch authentication signature
        const authRes = await fetch("/api/imagekit-auth");
        if (!authRes.ok) throw new Error("Failed to authenticate photo upload");
        const authData = await authRes.json();

        // 2. Upload directly to ImageKit
        const formData = new FormData();
        formData.append("file", pfpFile);
        formData.append("fileName", `pfp_${Date.now()}_${pfpFile.name}`);
        formData.append("signature", authData.signature);
        formData.append("expire", authData.expire.toString());
        formData.append("token", authData.token);
        formData.append("publicKey", process.env.NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY || "public_l1vC4sX7+6rF8Lsz57P/9s=");

        const uploadRes = await fetch("https://upload.imagekit.io/api/v1/files/upload", {
          method: "POST",
          body: formData,
        });

        if (!uploadRes.ok) {
          throw new Error("Direct upload failed");
        }

        const uploadData = await uploadRes.json();
        uploadedPfpUrl = uploadData.url;
        setPfpUrl(uploadedPfpUrl); // Cache in state
      } catch (err: any) {
        console.error(err);
        setErrorText("PFP Upload failed. Please use a smaller file or try without a profile picture.");
        setIsSubmitting(false);
        return;
      }
    }

    setErrorText("Creating your account...");
    try {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "signup",
          username,
          name,
          age: age ? parseInt(age) : null,
          bio,
          pfpUrl: uploadedPfpUrl,
          turnstileToken
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Signup failed");
      }

      // Proceed to mnemonic safety review
      setGeneratedMnemonic(data.mnemonic);
      setSessionToken(data.sessionToken);
      setUserProfile(data.user);
      setMode("signup-mnemonic");
    } catch (err: any) {
      setErrorText(err.message || "Signup failed. Try again.");
      if (window.turnstile) window.turnstile.reset();
    } finally {
      setIsSubmitting(false);
    }
  };

  // Perform Mnemonic Login
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginMnemonic.trim()) return;

    setIsSubmitting(true);
    setErrorText(null);

    try {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "login",
          mnemonic: loginMnemonic.trim()
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Login failed");
      }

      onComplete(data.sessionToken, data.user);
    } catch (err: any) {
      setErrorText(err.message || "Failed to log in. Check your phrase.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Perform Admin Login
  const handleAdminLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminPassphrase.trim()) return;

    setIsSubmitting(true);
    setErrorText(null);

    try {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "admin-login",
          adminPassphrase: adminPassphrase.trim()
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Admin login failed");
      }

      onComplete(data.sessionToken, data.user);
    } catch (err: any) {
      setErrorText(err.message || "Invalid Admin Passphrase");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Copy mnemonic helper
  const handleCopy = () => {
    navigator.clipboard.writeText(generatedMnemonic);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-background/85 backdrop-blur-sm flex items-center justify-center p-4">
      <SquircleClip 
        cornerRadius={24}
        cornerSmoothing={0.6}
        className="w-full max-w-md relative shadow-xl animate-in zoom-in-95 duration-200"
      >
        <div className="absolute inset-0 bg-card overflow-hidden" />
        <div className="relative z-10 p-6 flex flex-col justify-between w-full h-full">
        
        {/* Glow effect */}
        <div className="absolute top-0 right-0 -mr-16 -mt-16 h-32 w-32 rounded-full bg-primary/20 blur-3xl"></div>
        <div className="absolute bottom-0 left-0 -ml-16 -mb-16 h-32 w-32 rounded-full bg-emerald-500/10 blur-3xl"></div>
        
        <div className="relative z-10 flex flex-col items-center mb-5">
          <Logo className="size-10 mb-2 text-primary" />
          <h2 className="text-xl font-bold tracking-tight">
            {mode === "admin-login" ? "Admin Gateway" : "Secure Messenger"}
          </h2>
          <p className="text-xs text-muted-foreground mt-1 text-center">
            {mode === "login" && "Enter your secret phrase to access your chats"}
            {mode === "signup-details" && "Step 1: Set up your profile"}
            {mode === "signup-username" && "Step 2: Choose your handle"}
            {mode === "signup-mnemonic" && "Step 3: Save your access key"}
            {mode === "admin-login" && "Enter developer credentials"}
          </p>
        </div>

        {errorText && (
          <div className="relative z-10 mb-4 p-3 rounded-lg bg-destructive/15 text-destructive text-xs flex items-start gap-2 animate-shake">
            <AlertCircle className="size-4 shrink-0 mt-0.5" />
            <span>{errorText}</span>
          </div>
        )}

        {/* ── 1. LOG IN VIEW ── */}
        {mode === "login" && (
          <form onSubmit={handleLoginSubmit} className="relative z-10 space-y-4">
            <div className="space-y-2">
              <label htmlFor="login-key" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Secret Passphrase (3 words)
              </label>
              <Input
                id="login-key"
                type="text"
                placeholder="e.g. cozy-blue-panda"
                value={loginMnemonic}
                onChange={(e) => setLoginMnemonic(e.target.value)}
                required
                disabled={isSubmitting}
                className="h-11 bg-background text-center font-mono placeholder:font-sans placeholder:text-center text-sm"
              />
            </div>

            <Button type="submit" className="w-full h-11" disabled={!loginMnemonic.trim() || isSubmitting}>
              {isSubmitting ? "Opening Vault..." : "Sign In"}
            </Button>

            <div className="flex flex-col items-center gap-2.5 pt-2 text-xs">
              <span className="text-muted-foreground">
                New to the platform?{" "}
                <button
                  type="button"
                  onClick={() => setMode("signup-details")}
                  className="text-primary font-semibold hover:underline bg-none border-none p-0"
                >
                  Create Account
                </button>
              </span>
            </div>
          </form>
        )}

        {/* ── 2. SIGNUP DETAILS VIEW ── */}
        {mode === "signup-details" && (
          <div className="relative z-10 space-y-4">
            <div className="flex flex-col items-center gap-3 py-1">
              <div 
                className="size-16 rounded-full border border-dashed border-border bg-muted flex items-center justify-center cursor-pointer relative overflow-hidden group hover:border-primary transition-colors"
                onClick={() => fileInputRef.current?.click()}
              >
                {pfpPreviewUrl ? (
                  <img src={pfpPreviewUrl} alt="PFP preview" className="size-full object-cover" />
                ) : (
                  <Upload className="size-5 text-muted-foreground group-hover:text-primary transition-colors" />
                )}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-[9px] text-white font-bold transition-opacity">
                  Upload PFP
                </div>
              </div>
              <input 
                ref={fileInputRef} 
                type="file" 
                accept="image/*" 
                className="hidden" 
                onChange={handlePfpSelection} 
              />
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Display Name</label>
                <Input
                  placeholder="e.g. Jane Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={30}
                  className="bg-background"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-1 space-y-1">
                  <label className="text-xs font-semibold">Age (Years)</label>
                  <Input
                    type="number"
                    placeholder="e.g. 21"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className="bg-background text-center"
                  />
                </div>
                <div className="col-span-2 space-y-1">
                  <label className="text-xs font-semibold">About / Bio</label>
                  <Input
                    placeholder="e.g. Let's chat!"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    maxLength={100}
                    className="bg-background"
                  />
                </div>
              </div>
            </div>

            <Button 
              className="w-full h-11 mt-4" 
              onClick={() => setMode("signup-username")}
              disabled={!name.trim() || isSubmitting}
            >
              Next Step
            </Button>

            <button 
              onClick={() => setMode("login")} 
              className="w-full text-center text-xs text-muted-foreground hover:underline pt-1 block"
            >
              Back to Sign In
            </button>
          </div>
        )}

        {/* ── 3. SIGNUP USERNAME & TURNSTILE VIEW ── */}
        {mode === "signup-username" && (
          <form onSubmit={handleSignupSubmit} className="relative z-10 space-y-4">
            <div className="space-y-2">
              <label htmlFor="username" className="text-xs font-semibold">
                Set Username (Letters and underscores only)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-muted-foreground text-sm font-semibold">@</span>
                <Input
                  id="username"
                  placeholder="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.replace(/[^a-zA-Z_]/g, ""))}
                  required
                  disabled={isSubmitting}
                  className="pl-7 bg-background font-semibold"
                />
              </div>
              
              {isUsernameChecking && (
                <p className="text-[10px] text-muted-foreground animate-pulse">Checking handle availability...</p>
              )}

              {usernameStatus && (
                <div className="text-[10px] space-y-1">
                  {usernameStatus.available ? (
                    <p className="text-emerald-500 font-semibold flex items-center gap-1">
                      <Check className="size-3" /> Handle available!
                    </p>
                  ) : (
                    <>
                      <p className="text-destructive font-semibold">{usernameStatus.error}</p>
                      {usernameStatus.suggestions && usernameStatus.suggestions.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          <span className="text-muted-foreground">Try:</span>
                          {usernameStatus.suggestions.map((suggestion) => (
                            <button
                              key={suggestion}
                              type="button"
                              onClick={() => setUsername(suggestion)}
                              className="px-2 py-0.5 rounded bg-muted hover:bg-primary/20 hover:text-primary text-[10px] font-semibold transition-colors"
                            >
                              @{suggestion}
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Cloudflare Turnstile */}
            {process.env.NODE_ENV !== "development" && (
              <div className="flex justify-center py-1">
                <div ref={turnstileRef} className="min-h-[65px] flex items-center justify-center scale-95 origin-center"></div>
              </div>
            )}

            <Button
              type="submit"
              className="w-full h-11"
              disabled={!usernameStatus?.available || isUsernameChecking || (!turnstileToken && process.env.NODE_ENV !== "development") || isSubmitting}
            >
              {isSubmitting ? "Generating Account..." : "Generate Passphrase"}
            </Button>

            <button 
              type="button"
              onClick={() => setMode("signup-details")} 
              className="w-full text-center text-xs text-muted-foreground hover:underline"
            >
              Back
            </button>
          </form>
        )}

        {/* ── 4. SIGNUP MNEMONIC DISPLAY ── */}
        {mode === "signup-mnemonic" && (
          <div className="relative z-10 space-y-4">
            <div className="p-3 bg-primary/5 border border-primary/10 rounded-xl text-center space-y-2.5">
              <KeyRound className="size-8 text-primary mx-auto" />
              <p className="text-xs text-muted-foreground max-w-xs mx-auto leading-relaxed">
                Copy and save this phrase. It is the **only way** to access your account. We cannot recover lost keys.
              </p>
              
              <div className="p-3 rounded-lg bg-background border border-border flex items-center justify-between gap-3 font-mono font-bold text-primary select-all text-sm tracking-wider">
                <span>{generatedMnemonic}</span>
                <Button 
                  type="button" 
                  size="icon-sm" 
                  variant="ghost" 
                  onClick={handleCopy} 
                  className="shrink-0 hover:bg-muted"
                >
                  {copied ? <Check className="size-4 text-emerald-500" /> : <Copy className="size-4" />}
                </Button>
              </div>
            </div>

            <Button 
              className="w-full h-11 flex items-center justify-center gap-2"
              onClick={() => {
                if (sessionToken && userProfile) {
                  onComplete(sessionToken, userProfile);
                }
              }}
            >
              <ShieldCheck className="size-4" />
              I Have Saved My Phrase
            </Button>
          </div>
        )}

        {/* ── 5. ADMIN LOGIN VIEW ── */}
        {mode === "admin-login" && (
          <form onSubmit={handleAdminLoginSubmit} className="relative z-10 space-y-4">
            <div className="space-y-2">
              <label htmlFor="admin-key" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Admin Master Secret
              </label>
              <Input
                id="admin-key"
                type="password"
                placeholder="••••••••••••••••"
                value={adminPassphrase}
                onChange={(e) => setAdminPassphrase(e.target.value)}
                required
                disabled={isSubmitting}
                className="h-11 bg-background text-center text-sm"
              />
            </div>

            <Button type="submit" className="w-full h-11" disabled={!adminPassphrase.trim() || isSubmitting}>
              {isSubmitting ? "Authenticating Admin..." : "Unlock Dashboard"}
            </Button>

          </form>
        )}

        </div>
        <div className="absolute inset-0 pointer-events-none z-20 border border-border/20" />
      </SquircleClip>
    </div>
  );
}
