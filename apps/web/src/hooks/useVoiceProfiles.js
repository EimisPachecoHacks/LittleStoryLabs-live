import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export function useVoiceProfiles() {
  const queryClient = useQueryClient();

  const voicesQuery = useQuery({
    queryKey: ["voice-profiles"],
    queryFn: async () => {
      const res = await fetch("/api/voice-profiles");
      if (!res.ok) {
        throw new Error(
          `When fetching /api/voice-profiles, the response was [${res.status}] ${res.statusText}`,
        );
      }
      const data = await res.json();
      return Array.isArray(data?.voices) ? data.voices : [];
    },
  });

  const createVoiceMutation = useMutation({
    mutationFn: async ({ name, sampleUrl }) => {
      const safeName = String(name || "").trim();
      if (!safeName) {
        throw new Error("Please enter a voice name.");
      }
      if (!sampleUrl) {
        throw new Error("Missing recorded audio.");
      }

      const res = await fetch("/api/voice-profiles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: safeName,
          sampleUrl,
          removeBackgroundNoise: false,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || "Could not create voice profile");
      }

      return res.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["voice-profiles"] });
    },
  });

  const allVoices = voicesQuery.data || [];
  const familyVoices = Array.isArray(allVoices)
    ? allVoices.filter((v) => v?.owner_id != null)
    : [];

  return {
    voicesQuery,
    createVoiceMutation,
    familyVoices,
  };
}
