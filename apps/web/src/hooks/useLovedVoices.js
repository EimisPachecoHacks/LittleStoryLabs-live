import { useQuery } from "@tanstack/react-query";

export function useLovedVoices(enabled) {
  const lovedVoicesQuery = useQuery({
    queryKey: ["voice-profiles"],
    enabled,
    queryFn: async () => {
      const res = await fetch("/api/voice-profiles");
      if (!res.ok) {
        throw new Error(
          `When fetching /api/voice-profiles, the response was [${res.status}] ${res.statusText}`,
        );
      }
      const data = await res.json();
      const all = Array.isArray(data?.voices) ? data.voices : [];
      return all.filter((v) => v?.owner_id != null);
    },
  });

  return {
    lovedVoicesQuery,
    lovedVoices: lovedVoicesQuery.data || [],
  };
}
