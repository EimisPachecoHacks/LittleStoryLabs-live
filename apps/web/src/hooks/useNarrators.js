import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export function useNarrators() {
  const queryClient = useQueryClient();

  const narratorsQuery = useQuery({
    queryKey: ["littlestorylabs-narrators"],
    queryFn: async () => {
      const res = await fetch("/api/elevenlabs/narrators");
      if (!res.ok) {
        throw new Error(
          `When fetching /api/elevenlabs/narrators, the response was [${res.status}] ${res.statusText}`,
        );
      }
      const data = await res.json();
      return {
        narrators: Array.isArray(data?.narrators) ? data.narrators : [],
        languages: Array.isArray(data?.languages) ? data.languages : [],
      };
    },
  });

  const preferencesQuery = useQuery({
    queryKey: ["user-preferences"],
    queryFn: async () => {
      const res = await fetch("/api/user/preferences");
      if (!res.ok) {
        throw new Error(
          `When fetching /api/user/preferences, the response was [${res.status}] ${res.statusText}`,
        );
      }
      const data = await res.json();
      return data?.preferences || {};
    },
  });

  const savePreferencesMutation = useMutation({
    mutationFn: async (patch) => {
      const res = await fetch("/api/user/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || "Could not save preferences");
      }
      return res.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["user-preferences"] });
    },
  });

  const narrators = narratorsQuery.data?.narrators || [];
  const languages = narratorsQuery.data?.languages || [];
  const preferences = preferencesQuery.data || {};
  const selectedNarratorVoiceId = preferences?.defaultNarratorVoiceId
    ? String(preferences.defaultNarratorVoiceId)
    : null;

  return {
    narratorsQuery,
    preferencesQuery,
    savePreferencesMutation,
    narrators,
    languages,
    selectedNarratorVoiceId,
  };
}
