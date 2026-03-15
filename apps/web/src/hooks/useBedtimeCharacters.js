import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  getAiBuddiesFromCharacters,
  getKidProfileFromCharacters,
  getKidExtraPhotos,
} from "@/utils/characterFilters";

function safeTrim(v) {
  return String(v || "").trim();
}

export function useBedtimeCharacters() {
  const charactersQuery = useQuery({
    queryKey: ["characters"],
    queryFn: async () => {
      const res = await fetch("/api/characters");
      if (!res.ok) {
        throw new Error(
          `When fetching /api/characters, the response was [${res.status}] ${res.statusText}`,
        );
      }
      const data = await res.json();
      return Array.isArray(data?.characters) ? data.characters : [];
    },
  });

  const allCharacters = charactersQuery.data || [];

  const kidProfile = useMemo(() => {
    return getKidProfileFromCharacters(allCharacters);
  }, [allCharacters]);

  const buddies = useMemo(() => {
    return getAiBuddiesFromCharacters(allCharacters);
  }, [allCharacters]);

  const { toyPhotoUrl, petPhotoUrl } = useMemo(() => {
    return kidProfile
      ? getKidExtraPhotos(kidProfile)
      : { toyPhotoUrl: null, petPhotoUrl: null };
  }, [kidProfile]);

  const kidName = safeTrim(kidProfile?.name);
  const kidPhotoUrl = safeTrim(kidProfile?.image_url);
  const kidReady = !!kidProfile?.id && !!kidName && !!kidPhotoUrl;

  return {
    charactersQuery,
    allCharacters,
    kidProfile,
    buddies,
    kidName,
    kidPhotoUrl,
    kidReady,
    toyPhotoUrl,
    petPhotoUrl,
  };
}
