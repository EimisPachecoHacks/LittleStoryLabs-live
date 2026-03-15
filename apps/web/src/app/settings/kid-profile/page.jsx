"use client";

import { useCallback, useMemo, useState, useEffect, useRef } from "react";
import {
  ArrowLeft,
  Camera,
  Loader2,
  Save,
  Trash2,
  Upload,
  Calendar,
  Sparkles,
  RefreshCw,
} from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import useUser from "@/utils/useUser";
import useUpload from "@/utils/useUpload";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

// Move PhotoRow outside the main component to prevent re-render issues
function PhotoRow({
  title,
  subtitle,
  photoUrl,
  localPreviewUrl,
  onUpload,
  onRemove,
  keepTapText,
  theme,
}) {
  const shownUrl = localPreviewUrl || photoUrl;
  const hasPhoto = !!shownUrl;
  const hintText = keepTapText ? "Tap to change photo" : subtitle;

  return (
    <div className="flex items-center justify-between gap-4 py-4 border-b border-black/5 last:border-b-0">
      <div className="flex items-center gap-4">
        <div
          className="w-16 h-16 rounded-2xl overflow-hidden bg-white/70 border border-black/10 shadow-sm flex items-center justify-center"
          style={{ borderColor: theme.accent + "33" }}
        >
          {hasPhoto ? (
            <img
              src={shownUrl}
              alt={title}
              className="w-full h-full object-cover"
            />
          ) : (
            <Camera className="w-6 h-6 text-black/30" />
          )}
        </div>

        <div>
          <div
            className="text-sm font-bold"
            style={{ color: theme.primaryText }}
          >
            {title}
          </div>
          <div
            className="text-xs opacity-70"
            style={{ color: theme.secondaryText }}
          >
            {hintText}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <label className="relative cursor-pointer">
          <div
            className="neu-btn px-3 py-2 rounded-xl text-sm font-bold flex items-center gap-2"
            style={{ color: theme.secondaryText }}
          >
            <Upload className="w-4 h-4" />
            Upload
          </div>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                onUpload(file);
              }
              e.target.value = "";
            }}
            className="absolute inset-0 opacity-0 cursor-pointer"
          />
        </label>

        <button
          type="button"
          onClick={onRemove}
          disabled={!hasPhoto}
          className="neu-flat px-3 py-2 rounded-xl text-sm font-bold flex items-center gap-2 disabled:opacity-40"
          style={{ color: theme.secondaryText }}
        >
          <Trash2 className="w-4 h-4" />
          Remove
        </button>
      </div>
    </div>
  );
}

export default function KidProfilePage() {
  const { theme } = useTheme();
  const { data: user, loading: userLoading } = useUser();
  const [upload, { loading: uploadLoading }] = useUpload();
  const queryClient = useQueryClient();

  const colorOptions = useMemo(
    () => [
      "#F87171", // red
      "#FB923C", // orange
      "#FBBF24", // amber
      "#34D399", // green
      "#22D3EE", // cyan
      "#60A5FA", // blue
      "#A78BFA", // purple
      "#F472B6", // pink
      "#111827", // almost black
    ],
    [],
  );

  const interestOptions = useMemo(
    () => [
      "Animals",
      "Art",
      "Music",
      "Sports",
      "Space",
      "Dinosaurs",
      "Princesses",
      "Cars",
      "Nature",
      "Magic",
      "Science",
      "Reading",
      "Cooking",
      "Dancing",
    ],
    [],
  );

  const parseTraits = useCallback((traits) => {
    const safe = typeof traits === "string" ? traits : "";
    const read = (key) => {
      const re = new RegExp(`^${key}:\\s*(.*)$`, "mi");
      const match = safe.match(re);
      if (!match) return "";
      return (match[1] || "").trim();
    };

    const birthday = read("Birthday");
    const pronouns = read("Pronouns");
    const color = read("Color");
    const interestsRaw = read("Interests");
    const toyPhotoUrl = read("ToyPhoto");
    const petPhotoUrl = read("PetPhoto");
    const avatarUrl = read("AvatarUrl");

    const interests = interestsRaw
      ? interestsRaw
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    return {
      birthday,
      pronouns,
      color,
      interests,
      toyPhotoUrl,
      petPhotoUrl,
      avatarUrl,
    };
  }, []);

  const buildTraits = useCallback(
    ({
      birthday,
      pronouns,
      color,
      interests,
      toyPhotoUrl,
      petPhotoUrl,
      avatarUrl,
    }) => {
      const lines = [];
      if (birthday) {
        lines.push(`Birthday: ${birthday}`);
      }
      if (pronouns) {
        lines.push(`Pronouns: ${pronouns}`);
      }
      if (color) {
        lines.push(`Color: ${color}`);
      }
      if (Array.isArray(interests) && interests.length > 0) {
        lines.push(`Interests: ${interests.join(", ")}`);
      }
      if (toyPhotoUrl) {
        lines.push(`ToyPhoto: ${toyPhotoUrl}`);
      }
      if (petPhotoUrl) {
        lines.push(`PetPhoto: ${petPhotoUrl}`);
      }
      if (avatarUrl) {
        lines.push(`AvatarUrl: ${avatarUrl}`);
      }
      return lines.join("\n");
    },
    [],
  );

  const { data, isLoading } = useQuery({
    queryKey: ["kid-profile-character"],
    queryFn: async () => {
      const res = await fetch("/api/characters?type=kid_profile");
      if (!res.ok) {
        throw new Error(
          `When fetching /api/characters, the response was [${res.status}] ${res.statusText}`,
        );
      }
      return res.json();
    },
  });

  const initial = useMemo(() => {
    const chars = data?.characters || [];
    const first = chars.length > 0 ? chars[0] : null;
    if (!first) {
      return {
        characterId: null,
        name: "",
        birthday: "",
        pronouns: "",
        talents: "",
        color: "",
        interests: [],
        imageUrl: "",
        toyPhotoUrl: "",
        petPhotoUrl: "",
        avatarUrl: "",
      };
    }

    const traits = parseTraits(first.personality_traits);

    return {
      characterId: first.id,
      name: first.name || "",
      birthday: traits.birthday,
      pronouns: traits.pronouns,
      talents: first.description || "",
      color: traits.color,
      interests: traits.interests,
      imageUrl: first.image_url || "",
      toyPhotoUrl: traits.toyPhotoUrl,
      petPhotoUrl: traits.petPhotoUrl,
      avatarUrl: traits.avatarUrl,
    };
  }, [data, parseTraits]);

  const [formData, setFormData] = useState(initial);

  // Avatar generation state
  const [isGeneratingAvatar, setIsGeneratingAvatar] = useState(false);

  // When the query resolves, hydrate local state once.
  const hasHydratedRef = useRef(false);
  useEffect(() => {
    if (isLoading) {
      return;
    }

    // first hydration
    if (!hasHydratedRef.current) {
      hasHydratedRef.current = true;
      setFormData(initial);
      return;
    }

    // if the user had no character, and one appears later (e.g. created elsewhere), hydrate it.
    if (formData.characterId === null && initial.characterId !== null) {
      setFormData(initial);
    }
  }, [isLoading, initial, formData.characterId]);

  // Calculate age from birthday
  const calculatedAge = useMemo(() => {
    if (!formData.birthday) return null;
    try {
      const birthDate = new Date(formData.birthday);
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();
      if (
        monthDiff < 0 ||
        (monthDiff === 0 && today.getDate() < birthDate.getDate())
      ) {
        age--;
      }
      return age >= 0 ? age : null;
    } catch {
      return null;
    }
  }, [formData.birthday]);

  // Generate avatar from the kid's photo
  const generateAvatar = useCallback(
    async (imageUrl, childName) => {
      if (!imageUrl || isGeneratingAvatar) return;

      setIsGeneratingAvatar(true);
      const toastId = toast.loading(
        "Creating your child's winged avatar... ✨",
      );

      try {
        const res = await fetch("/api/agents/kid-avatar", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageUrl,
            childName: childName || "the child",
          }),
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(
            errData.error || `Avatar generation failed (${res.status})`,
          );
        }

        const result = await res.json();
        if (result.avatarUrl) {
          setFormData((prev) => ({ ...prev, avatarUrl: result.avatarUrl }));
          toast.success("Avatar created! 🧚 Save your profile to keep it.", {
            id: toastId,
          });
          // Invalidate the floating avatar query so it updates
          queryClient.invalidateQueries({ queryKey: ["kid-profile-avatar"] });
        } else {
          toast.error("No avatar was generated. Try again.", { id: toastId });
        }
      } catch (error) {
        console.error("Avatar generation error:", error);
        toast.error(error.message || "Failed to create avatar", {
          id: toastId,
        });
      } finally {
        setIsGeneratingAvatar(false);
      }
    },
    [isGeneratingAvatar, queryClient],
  );

  const saveMutation = useMutation({
    mutationFn: async () => {
      const method = formData.characterId ? "PUT" : "POST";
      const url = formData.characterId
        ? `/api/characters/${formData.characterId}`
        : "/api/characters";

      const safeName = (formData.name || "").trim();
      const safeInterests = Array.isArray(formData.interests)
        ? formData.interests
        : [];

      const personalityTraits = buildTraits({
        birthday: formData.birthday,
        pronouns: formData.pronouns,
        color: formData.color,
        interests: safeInterests,
        toyPhotoUrl: formData.toyPhotoUrl,
        petPhotoUrl: formData.petPhotoUrl,
        avatarUrl: formData.avatarUrl,
      });

      const payload = {
        name: safeName,
        imageUrl:
          formData.imageUrl ||
          "https://images.unsplash.com/photo-1602030028438-4cf334341b51?q=80&w=1000&auto=format&fit=crop",
        description: formData.talents,
        personalityTraits,
        consistencyPrompt: `A cute illustration of ${safeName}`,
        characterType: "kid_profile",
      };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        throw new Error(
          `When saving kid profile, the response was [${res.status}] ${res.statusText}`,
        );
      }
      return res.json();
    },
    onSuccess: (result) => {
      const newId = result?.character?.id;
      if (!formData.characterId && newId) {
        setFormData((prev) => ({ ...prev, characterId: newId }));
      }
      queryClient.invalidateQueries({ queryKey: ["kid-profile-character"] });
      queryClient.invalidateQueries({ queryKey: ["kid-profile-avatar"] });
      toast.success("Profile saved successfully!");
    },
    onError: (error) => {
      console.error(error);
      toast.error("Failed to save profile");
    },
  });

  const onPickMainPhoto = useCallback(
    async (file) => {
      if (!file) return;
      const toastId = toast.loading("Uploading photo...");
      const { url, error } = await upload({ file });
      if (error) {
        toast.error(error, { id: toastId });
        return;
      }
      setFormData((prev) => ({ ...prev, imageUrl: url }));
      toast.success("Photo uploaded!", { id: toastId });

      // Auto-generate the avatar from the uploaded photo
      generateAvatar(url, formData.name);
    },
    [upload, generateAvatar, formData.name],
  );

  // Show selected pictures instantly (even before upload finishes)
  const [toyLocalPreviewUrl, setToyLocalPreviewUrl] = useState(null);
  const [petLocalPreviewUrl, setPetLocalPreviewUrl] = useState(null);
  const toyPreviewToRevokeRef = useRef(null);
  const petPreviewToRevokeRef = useRef(null);

  useEffect(() => {
    return () => {
      try {
        if (toyPreviewToRevokeRef.current) {
          URL.revokeObjectURL(toyPreviewToRevokeRef.current);
        }
      } catch {
        // ignore
      }
      try {
        if (petPreviewToRevokeRef.current) {
          URL.revokeObjectURL(petPreviewToRevokeRef.current);
        }
      } catch {
        // ignore
      }
    };
  }, []);

  const onPickExtraPhoto = useCallback(
    async (key, file) => {
      if (!file) return;

      // Instant local preview
      try {
        const localUrl = URL.createObjectURL(file);
        if (key === "toyPhotoUrl") {
          if (toyPreviewToRevokeRef.current) {
            URL.revokeObjectURL(toyPreviewToRevokeRef.current);
          }
          toyPreviewToRevokeRef.current = localUrl;
          setToyLocalPreviewUrl(localUrl);
        }
        if (key === "petPhotoUrl") {
          if (petPreviewToRevokeRef.current) {
            URL.revokeObjectURL(petPreviewToRevokeRef.current);
          }
          petPreviewToRevokeRef.current = localUrl;
          setPetLocalPreviewUrl(localUrl);
        }
      } catch {
        // ignore
      }

      const toastId = toast.loading("Uploading picture...");
      const { url, mimeType, error } = await upload({ file });
      if (error) {
        console.error("Extra picture upload failed:", { key, error });
        toast.error(error, { id: toastId });
        return;
      }
      if (mimeType && !String(mimeType).startsWith("image/")) {
        toast.error("That file isn't an image. Please pick a picture.", {
          id: toastId,
        });
        return;
      }

      // Replace local preview with the final uploaded URL
      if (key === "toyPhotoUrl") {
        setToyLocalPreviewUrl(null);
      }
      if (key === "petPhotoUrl") {
        setPetLocalPreviewUrl(null);
      }

      setFormData((prev) => ({ ...prev, [key]: url }));
      toast.success("Picture uploaded!", { id: toastId });
    },
    [upload],
  );

  const pronounOptions = useMemo(
    () => ["She/Her", "He/Him", "They/Them", "Other"],
    [],
  );

  const headerColor = theme.primaryText;
  const subTextColor = theme.secondaryText;

  const isAuthed = !!user;
  const showAuthGate = !userLoading && !isAuthed;

  const isSaving = saveMutation.isPending;

  const onToggleInterest = (interest) => {
    setFormData((prev) => {
      const current = Array.isArray(prev.interests) ? prev.interests : [];
      const has = current.includes(interest);
      const next = has
        ? current.filter((x) => x !== interest)
        : [...current, interest];
      return { ...prev, interests: next };
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isAuthed) {
      toast.error("Please sign in first.");
      return;
    }
    saveMutation.mutate();
  };

  return (
    <div
      className="min-h-screen relative overflow-hidden transition-colors duration-1000"
      style={{ backgroundColor: "var(--bg-color)" }}
    >
      <style jsx global>{`
        @keyframes avatarPreviewFloat {
          0%, 100% { transform: translateY(0px) rotate(-2deg); }
          50% { transform: translateY(-12px) rotate(2deg); }
        }
        @keyframes avatarPreviewGlow {
          0%, 100% { box-shadow: 0 4px 20px rgba(255,200,100,0.3); }
          50% { box-shadow: 0 8px 30px rgba(255,200,100,0.5); }
        }
        @keyframes sparkleFloat {
          0% { transform: translateY(0) scale(1); opacity: 1; }
          100% { transform: translateY(-20px) scale(0); opacity: 0; }
        }
      `}</style>

      {/* Background Overlay */}
      <div
        className="absolute inset-0 z-0 transition-opacity duration-1000 opacity-60 pointer-events-none"
        style={{
          backgroundImage: `url('${theme.bg}')`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
      <div className="absolute inset-0 bg-white/80 z-0 pointer-events-none backdrop-blur-sm" />

      <div className="relative z-10 max-w-3xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-center mb-8">
          <button
            onClick={() => window.history.back()}
            className="p-3 rounded-full hover:bg-black/5 transition-colors -ml-3"
            style={{ color: headerColor }}
            aria-label="Back"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <h1
            className="text-2xl font-bold flex-1 text-center mr-9"
            style={{ color: headerColor }}
          >
            Kid Profile
          </h1>
        </div>

        {showAuthGate ? (
          <div className="neu-flat p-8 rounded-3xl">
            <h2
              className="text-lg font-bold mb-2"
              style={{ color: headerColor }}
            >
              Sign in to edit your kid profile
            </h2>
            <p className="opacity-80" style={{ color: subTextColor }}>
              This page saves to your account.
            </p>
            <div className="mt-6 flex gap-3">
              <a
                href="/account/signin"
                className="neu-btn px-5 py-3 rounded-xl font-bold"
                style={{ color: subTextColor }}
              >
                Sign In
              </a>
              <a
                href="/account/signup"
                className="neu-flat px-5 py-3 rounded-xl font-bold"
                style={{ color: subTextColor }}
              >
                Create Account
              </a>
            </div>
          </div>
        ) : isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Child picture & color */}
            <div className="neu-flat p-6 rounded-3xl">
              <div className="flex items-start justify-between gap-6 flex-col md:flex-row">
                <div className="flex items-start gap-5">
                  <div className="flex flex-col items-center justify-center gap-3">
                    <div className="relative group cursor-pointer">
                      <div
                        className="w-28 h-28 rounded-full overflow-hidden border-4 bg-gray-100 shadow-md transition-transform group-hover:scale-105"
                        style={{ borderColor: theme.accent }}
                      >
                        {formData.imageUrl ? (
                          <img
                            src={formData.imageUrl}
                            alt="Kid profile"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-gray-300">
                            <Camera className="w-10 h-10" />
                          </div>
                        )}

                        <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <Camera className="w-8 h-8 text-white" />
                        </div>
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          onPickMainPhoto(file);
                          e.target.value = "";
                        }}
                        className="absolute inset-0 opacity-0 cursor-pointer"
                        aria-label="Upload kid profile photo"
                      />
                    </div>

                    {/* Keep this text as requested */}
                    <p
                      className="text-sm font-medium opacity-70"
                      style={{ color: subTextColor }}
                    >
                      Tap to change photo
                    </p>
                  </div>

                  <div className="pt-1">
                    <div
                      className="text-lg font-bold"
                      style={{ color: headerColor }}
                    >
                      Child picture & color
                    </div>
                    <div
                      className="text-sm opacity-75 mt-1"
                      style={{ color: subTextColor }}
                    >
                      Pick their favorite color to personalize the app.
                    </div>
                  </div>
                </div>

                <div className="w-full md:w-auto">
                  <div
                    className="text-sm font-bold mb-3"
                    style={{ color: headerColor }}
                  >
                    Favorite color
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {colorOptions.map((c) => {
                      const isSelected = formData.color === c;
                      const ring = isSelected ? theme.accent : "transparent";
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() =>
                            setFormData((p) => ({ ...p, color: c }))
                          }
                          className="w-10 h-10 rounded-full border-2"
                          style={{
                            backgroundColor: c,
                            borderColor: ring,
                          }}
                          aria-label={`Select color ${c}`}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Winged Avatar Section */}
            <div className="neu-flat p-6 rounded-3xl">
              <div className="mb-4">
                <div
                  className="text-lg font-bold flex items-center gap-2"
                  style={{ color: headerColor }}
                >
                  <Sparkles
                    className="w-5 h-5"
                    style={{ color: theme.accent }}
                  />
                  Winged Avatar
                </div>
                <div
                  className="text-sm opacity-75 mt-1"
                  style={{ color: subTextColor }}
                >
                  A magical flying version of your child that floats around the
                  app! ✨
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-6">
                {/* Avatar preview */}
                <div className="flex flex-col items-center gap-3">
                  <div
                    className="relative"
                    style={{
                      width: "120px",
                      height: "120px",
                    }}
                  >
                    {isGeneratingAvatar ? (
                      <div
                        className="w-full h-full rounded-full flex items-center justify-center"
                        style={{
                          background: `linear-gradient(135deg, ${theme.accent}22, ${theme.accent}44)`,
                          border: `3px dashed ${theme.accent}66`,
                        }}
                      >
                        <div className="flex flex-col items-center gap-2">
                          <Loader2
                            className="w-8 h-8 animate-spin"
                            style={{ color: theme.accent }}
                          />
                          <span
                            className="text-xs font-bold"
                            style={{ color: theme.secondaryText }}
                          >
                            Creating...
                          </span>
                        </div>
                      </div>
                    ) : formData.avatarUrl ? (
                      <div
                        style={{
                          animation:
                            "avatarPreviewFloat 4s ease-in-out infinite",
                        }}
                      >
                        <img
                          src={formData.avatarUrl}
                          alt="Winged avatar"
                          className="w-[120px] h-[120px] rounded-full object-cover"
                          style={{
                            border: "3px solid rgba(255,255,255,0.9)",
                            animation:
                              "avatarPreviewGlow 3s ease-in-out infinite",
                          }}
                        />
                        {/* Little sparkles around the avatar */}
                        {[0, 1, 2, 3, 4, 5].map((i) => (
                          <div
                            key={i}
                            className="absolute rounded-full"
                            style={{
                              width: "5px",
                              height: "5px",
                              backgroundColor: [
                                "#FFD700",
                                "#FF69B4",
                                "#87CEEB",
                                "#DDA0DD",
                                "#FFA500",
                                "#98FB98",
                              ][i],
                              left: `${15 + Math.cos((i / 6) * Math.PI * 2) * 55}px`,
                              top: `${15 + Math.sin((i / 6) * Math.PI * 2) * 55}px`,
                              animation: `avatarSparkle ${1.2 + i * 0.3}s ease-in-out infinite`,
                              animationDelay: `${i * 0.3}s`,
                            }}
                          />
                        ))}
                      </div>
                    ) : (
                      <div
                        className="w-full h-full rounded-full flex items-center justify-center"
                        style={{
                          background: `linear-gradient(135deg, ${theme.accent}11, ${theme.accent}22)`,
                          border: `2px dashed ${theme.accent}44`,
                        }}
                      >
                        <div className="flex flex-col items-center gap-1">
                          <Sparkles className="w-8 h-8 text-gray-300" />
                          <span className="text-xs text-gray-400 font-medium text-center px-2">
                            Upload a photo first
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Avatar info & actions */}
                <div className="flex-1 text-center sm:text-left">
                  {formData.avatarUrl ? (
                    <div>
                      <p
                        className="text-sm font-medium mb-3"
                        style={{ color: subTextColor }}
                      >
                        Your child's winged avatar will float around the app
                        like a little fairy! 🧚
                      </p>
                      <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
                        <button
                          type="button"
                          disabled={isGeneratingAvatar || !formData.imageUrl}
                          onClick={() =>
                            generateAvatar(formData.imageUrl, formData.name)
                          }
                          className="neu-btn px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 disabled:opacity-40"
                          style={{ color: subTextColor }}
                        >
                          <RefreshCw
                            className={`w-4 h-4 ${isGeneratingAvatar ? "animate-spin" : ""}`}
                          />
                          Regenerate
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setFormData((p) => ({ ...p, avatarUrl: "" }))
                          }
                          className="neu-flat px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2"
                          style={{ color: subTextColor }}
                        >
                          <Trash2 className="w-4 h-4" />
                          Remove
                        </button>
                      </div>
                    </div>
                  ) : formData.imageUrl ? (
                    <div>
                      <p
                        className="text-sm font-medium mb-3"
                        style={{ color: subTextColor }}
                      >
                        {isGeneratingAvatar
                          ? "Creating a magical winged avatar from your child's photo... ✨"
                          : "Ready to create a winged avatar from your child's photo!"}
                      </p>
                      {!isGeneratingAvatar && (
                        <button
                          type="button"
                          onClick={() =>
                            generateAvatar(formData.imageUrl, formData.name)
                          }
                          className="neu-btn px-5 py-3 rounded-xl font-bold flex items-center gap-2 mx-auto sm:mx-0"
                          style={{ color: subTextColor }}
                        >
                          <Sparkles
                            className="w-4 h-4"
                            style={{ color: theme.accent }}
                          />
                          Create Winged Avatar
                        </button>
                      )}
                    </div>
                  ) : (
                    <p
                      className="text-sm opacity-60"
                      style={{ color: subTextColor }}
                    >
                      Upload a child photo above to automatically create a cute
                      winged avatar that will fly around the app.
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* About your kid */}
            <div className="neu-flat p-6 rounded-3xl">
              <div className="mb-4">
                <div
                  className="text-lg font-bold"
                  style={{ color: headerColor }}
                >
                  About your kid
                </div>
                <div
                  className="text-sm opacity-75 mt-1"
                  style={{ color: subTextColor }}
                >
                  These details help us make stories feel more personal.
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="md:col-span-2">
                  <label
                    className="block text-sm font-bold mb-2 ml-1"
                    style={{ color: subTextColor }}
                  >
                    Name
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData((p) => ({ ...p, name: e.target.value }))
                    }
                    className="w-full bg-transparent border-b-2 border-gray-200 focus:border-black py-2 px-1 outline-none text-lg font-bold transition-colors"
                    style={{ color: headerColor }}
                    placeholder="Enter your child's name"
                    required
                  />
                </div>

                <div>
                  <label
                    className="block text-sm font-bold mb-2 ml-1"
                    style={{ color: subTextColor }}
                  >
                    Birthday
                  </label>
                  <div className="relative">
                    <input
                      type="date"
                      value={formData.birthday}
                      onChange={(e) =>
                        setFormData((p) => ({ ...p, birthday: e.target.value }))
                      }
                      max={new Date().toISOString().split("T")[0]}
                      className="w-full bg-white/70 border-2 border-gray-100 rounded-2xl px-4 py-3 outline-none text-base font-medium focus:border-gray-300 transition-colors"
                      style={{ color: headerColor }}
                    />
                    <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
                  </div>
                  {calculatedAge !== null && (
                    <div
                      className="text-xs opacity-70 mt-2 ml-1"
                      style={{ color: subTextColor }}
                    >
                      Age: {calculatedAge} years old
                    </div>
                  )}
                </div>

                <div>
                  <label
                    className="block text-sm font-bold mb-2 ml-1"
                    style={{ color: subTextColor }}
                  >
                    Pronouns
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {pronounOptions.map((p) => {
                      const isSelected = formData.pronouns === p;
                      const bg = isSelected
                        ? theme.accent + "22"
                        : "transparent";
                      const border = isSelected
                        ? theme.accent
                        : "rgba(0,0,0,0.08)";
                      return (
                        <button
                          key={p}
                          type="button"
                          onClick={() =>
                            setFormData((x) => ({ ...x, pronouns: p }))
                          }
                          className="px-3 py-3 rounded-2xl text-sm font-bold border"
                          style={{
                            color: headerColor,
                            backgroundColor: bg,
                            borderColor: border,
                          }}
                        >
                          {p}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="md:col-span-2">
                  <label
                    className="block text-sm font-bold mb-2 ml-1"
                    style={{ color: subTextColor }}
                  >
                    Kid talents
                  </label>
                  <input
                    type="text"
                    value={formData.talents}
                    onChange={(e) =>
                      setFormData((p) => ({ ...p, talents: e.target.value }))
                    }
                    className="w-full bg-transparent border-2 border-gray-100 rounded-2xl px-4 py-3 outline-none text-base font-medium focus:border-gray-300 transition-colors"
                    style={{ color: headerColor }}
                    placeholder="e.g., drawing, running, singing..."
                  />
                  <div
                    className="text-xs opacity-60 mt-2 ml-1"
                    style={{ color: subTextColor }}
                  >
                    What is your child good at or loves to do?
                  </div>
                </div>
              </div>
            </div>

            {/* Photos */}
            <div className="neu-flat p-6 rounded-3xl">
              <div className="mb-2">
                <div
                  className="text-lg font-bold"
                  style={{ color: headerColor }}
                >
                  Photos
                </div>
                <div
                  className="text-sm opacity-75 mt-1"
                  style={{ color: subTextColor }}
                >
                  Optional — add photos we can use for story details.
                </div>
              </div>

              <div className="mt-4">
                <PhotoRow
                  title="Favorite toy picture"
                  subtitle="Upload a picture"
                  photoUrl={formData.toyPhotoUrl}
                  localPreviewUrl={toyLocalPreviewUrl}
                  onUpload={(file) => onPickExtraPhoto("toyPhotoUrl", file)}
                  onRemove={() => {
                    setToyLocalPreviewUrl(null);
                    setFormData((p) => ({ ...p, toyPhotoUrl: "" }));
                  }}
                  theme={theme}
                />

                <PhotoRow
                  title="Pet picture"
                  subtitle="Upload a picture"
                  photoUrl={formData.petPhotoUrl}
                  localPreviewUrl={petLocalPreviewUrl}
                  onUpload={(file) => onPickExtraPhoto("petPhotoUrl", file)}
                  onRemove={() => {
                    setPetLocalPreviewUrl(null);
                    setFormData((p) => ({ ...p, petPhotoUrl: "" }));
                  }}
                  theme={theme}
                />
              </div>

              {(uploadLoading || uploadLoading === true) && (
                <div
                  className="mt-4 text-xs opacity-70"
                  style={{ color: subTextColor }}
                >
                  Uploading...
                </div>
              )}
            </div>

            {/* Interests */}
            <div className="neu-flat p-6 rounded-3xl">
              <div className="mb-4">
                <div
                  className="text-lg font-bold"
                  style={{ color: headerColor }}
                >
                  Interests
                </div>
                <div
                  className="text-sm opacity-75 mt-1"
                  style={{ color: subTextColor }}
                >
                  Pick a few things your kid loves.
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                {interestOptions.map((interest) => {
                  const selected = Array.isArray(formData.interests)
                    ? formData.interests.includes(interest)
                    : false;
                  const bg = selected
                    ? theme.accent + "22"
                    : "rgba(255,255,255,0.6)";
                  const border = selected ? theme.accent : "rgba(0,0,0,0.08)";

                  return (
                    <button
                      key={interest}
                      type="button"
                      onClick={() => onToggleInterest(interest)}
                      className="px-4 py-2 rounded-full text-sm font-bold border"
                      style={{
                        color: headerColor,
                        backgroundColor: bg,
                        borderColor: border,
                      }}
                    >
                      {interest}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Save */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="submit"
                disabled={isSaving}
                className="neu-btn px-6 py-4 rounded-2xl flex items-center justify-center gap-2 font-bold text-lg hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:scale-100"
                style={{ color: subTextColor }}
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-5 h-5" />
                    Save
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
