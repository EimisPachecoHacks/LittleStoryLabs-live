"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import {
  Book,
  Plus,
  Loader,
  Sparkles,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  LogIn,
  Trash2,
  X,
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTheme } from "@/context/ThemeContext";
import useUser from "@/utils/useUser";
import ThemeDecoration from "@/components/ThemeDecoration";

export default function LibraryPage() {
  const { theme } = useTheme();
  const { data: user, loading: userLoading } = useUser();
  const queryClient = useQueryClient();

  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const storiesQuery = useQuery({
    queryKey: ["stories"],
    queryFn: async () => {
      console.log("[Library] Fetching stories...");
      const response = await fetch("/api/stories");
      if (!response.ok) {
        if (response.status === 401) {
          throw new Error("UNAUTHENTICATED");
        }
        throw new Error(
          `When fetching /api/stories, the response was [${response.status}] ${response.statusText}`,
        );
      }
      const data = await response.json();
      console.log("[Library] Loaded", data.stories?.length || 0, "stories");
      return data.stories || [];
    },
    enabled: !userLoading,
  });

  const deleteStoryMutation = useMutation({
    mutationFn: async (storyId) => {
      console.log("[Library] Deleting story", storyId);
      const res = await fetch("/api/stories/" + storyId, { method: "DELETE" });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData?.error || "Delete failed (" + res.status + ")");
      }
      return res.json();
    },
    onSuccess: (data) => {
      console.log("[Library] Story deleted:", data?.deletedTitle);
      queryClient.invalidateQueries({ queryKey: ["stories"] });
      setConfirmDeleteId(null);
    },
    onError: (err) => {
      console.error("[Library] Delete error:", err);
    },
  });

  const handleDeleteClick = useCallback((e, storyId) => {
    e.preventDefault();
    e.stopPropagation();
    setConfirmDeleteId(storyId);
  }, []);

  const handleConfirmDelete = useCallback(
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (confirmDeleteId) {
        deleteStoryMutation.mutate(confirmDeleteId);
      }
    },
    [confirmDeleteId, deleteStoryMutation],
  );

  const handleCancelDelete = useCallback((e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setConfirmDeleteId(null);
  }, []);

  const stories = storiesQuery.data || [];
  const loading = storiesQuery.isLoading || userLoading;
  const error = storiesQuery.isError ? storiesQuery.error?.message : null;
  const isUnauthenticated = error === "UNAUTHENTICATED";

  const [pageSize, setPageSize] = useState(8);
  const [pageIndex, setPageIndex] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const pick = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      if (width < 640) return 2;
      if (width < 1024) {
        if (height < 700) return 2;
        return 4;
      }
      if (height < 780) return 4;
      return 8;
    };

    const apply = () => {
      const next = pick();
      setPageSize((prev) => (prev === next ? prev : next));
    };

    apply();
    window.addEventListener("resize", apply);
    return () => window.removeEventListener("resize", apply);
  }, []);

  useEffect(() => {
    const maxIdx = Math.max(0, Math.ceil(stories.length / pageSize) - 1);
    setPageIndex((prev) => Math.min(prev, maxIdx));
  }, [stories.length, pageSize]);

  const totalPages = useMemo(() => {
    return Math.max(1, Math.ceil(stories.length / pageSize));
  }, [stories.length, pageSize]);

  const pageStories = useMemo(() => {
    const start = pageIndex * pageSize;
    const end = start + pageSize;
    return stories.slice(start, end);
  }, [stories, pageIndex, pageSize]);

  const goPrev = useCallback(() => {
    setPageIndex((p) => Math.max(0, p - 1));
  }, []);

  const goNext = useCallback(() => {
    setPageIndex((p) => Math.min(totalPages - 1, p + 1));
  }, [totalPages]);

  if (loading) {
    return (
      <div
        className="h-[100dvh] relative overflow-hidden flex items-center justify-center"
        style={{ backgroundColor: "var(--bg-color)" }}
      >
        <div
          className="absolute inset-0 z-0"
          style={{
            backgroundImage: "url('" + theme.bg + "')",
            backgroundSize: "cover",
            backgroundPosition: "center",
            opacity: 0.6,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-white/40 to-white/60 z-0" />
        <Loader
          className="w-12 h-12 relative z-10"
          style={{ color: theme.accent, animation: "spin 1s linear infinite" }}
        />
      </div>
    );
  }

  const hasStories = stories.length > 0;
  const showPager = hasStories && totalPages > 1;
  const coverHeightClass = "h-32 sm:h-36";
  const isDeleting = deleteStoryMutation.isPending;

  return (
    <div
      className="h-[100dvh] relative overflow-hidden"
      style={{ backgroundColor: "var(--bg-color)" }}
    >
      <div
        className="absolute inset-0 z-0 transition-opacity duration-1000"
        style={{
          backgroundImage: "url('" + theme.bg + "')",
          backgroundSize: "cover",
          backgroundPosition: "center",
          opacity: 0.6,
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-white/40 to-white/60 z-0" />

      <div className="absolute top-10 right-10 w-32 md:w-48 opacity-80 pointer-events-none z-0">
        <ThemeDecoration
          src={theme.decoration}
          alt="Theme decoration"
          className="w-full h-auto"
        />
      </div>

      <div className="max-w-5xl mx-auto relative z-10 px-4 py-4 h-full flex flex-col">
        <div className="flex-none flex items-center justify-between gap-3 mb-4">
          <a
            href="/"
            className="neu-btn px-4 sm:px-6 py-3 hover:text-[#5a7a95] gap-2 inline-flex items-center"
            style={{ color: theme.secondaryText }}
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="hidden sm:inline">Back Home</span>
            <span className="sm:hidden">Back</span>
          </a>

          <a
            href="/create"
            className="neu-btn px-4 sm:px-6 py-3 text-sm sm:text-base gap-2 hover:text-[#5a7a95] inline-flex items-center"
            style={{ color: theme.secondaryText }}
          >
            <Plus className="w-5 h-5" />
            New Story
          </a>
        </div>

        <div className="flex-none text-center mb-4">
          <h1
            className="text-2xl sm:text-4xl font-bold drop-shadow-sm px-2"
            style={{ color: theme.primaryText }}
          >
            Saved Stories
          </h1>
          <p
            className="hidden sm:block text-base px-4"
            style={{ color: theme.secondaryText }}
          >
            Only stories you save at the end show up here
          </p>
          {user && (
            <p className="text-sm mt-2" style={{ color: theme.secondaryText }}>
              Signed in as: {user.email}
            </p>
          )}
        </div>

        {isUnauthenticated ? (
          <div className="flex-none mb-3 p-6 neu-flat text-center">
            <LogIn
              className="w-12 h-12 mx-auto mb-3"
              style={{ color: theme.accent }}
            />
            <h3
              className="text-xl font-bold mb-2"
              style={{ color: theme.primaryText }}
            >
              Sign In Required
            </h3>
            <p className="mb-4" style={{ color: theme.secondaryText }}>
              Please sign in to view your saved stories
            </p>
            <a
              href="/account/signin"
              className="neu-btn px-6 py-3 hover:text-[#5a7a95] gap-2 inline-flex items-center mx-auto"
              style={{ color: theme.secondaryText }}
            >
              <LogIn className="w-5 h-5" />
              Sign In
            </a>
          </div>
        ) : error ? (
          <div className="flex-none mb-3 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 shadow-[inset_2px_2px_5px_rgba(0,0,0,0.05)]">
            {error}
          </div>
        ) : null}

        {deleteStoryMutation.isError && (
          <div className="flex-none mb-3 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 shadow-[inset_2px_2px_5px_rgba(0,0,0,0.05)]">
            Could not delete story. Please try again.
          </div>
        )}

        {!isUnauthenticated && (
          <div className="flex-1 min-h-0 flex flex-col justify-center">
            {!hasStories ? (
              <div className="neu-flat p-6 sm:p-10 text-center">
                <Sparkles
                  className="w-16 h-16 mx-auto mb-4"
                  style={{ fill: theme.accent, color: theme.accent }}
                />
                <h2
                  className="text-2xl font-bold mb-3"
                  style={{ color: theme.primaryText }}
                >
                  No Stories Yet
                </h2>
                <p className="mb-6" style={{ color: theme.secondaryText }}>
                  Create your first story to see it here!
                </p>
                <a
                  href="/create"
                  className="neu-btn px-8 py-3 hover:text-[#5a7a95] gap-2 inline-flex items-center"
                  style={{ color: theme.secondaryText }}
                >
                  <Sparkles className="w-5 h-5" />
                  Get Started
                </a>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
                  {pageStories.map((story) => {
                    const href = "/story/" + story.id;
                    const hasCover = !!story.cover_image_url;
                    const coverClassName =
                      coverHeightClass +
                      " bg-gradient-to-br from-[#d8e4f0] to-[#c8d4e0] overflow-hidden";

                    const hasVoice = !!story.voice_name;
                    const voiceText = hasVoice ? story.voice_name : "No voice";
                    const voiceRowClassName = hasVoice
                      ? "flex items-center gap-2"
                      : "flex items-center gap-2 invisible";

                    const isThisDeleting =
                      isDeleting && confirmDeleteId === story.id;
                    const isConfirming = confirmDeleteId === story.id;

                    return (
                      <div key={story.id} className="w-full h-full relative">
                        {/* Delete confirmation overlay */}
                        {isConfirming && (
                          <div
                            className="absolute inset-0 z-20 rounded-[28px] bg-white/95 backdrop-blur-sm flex flex-col items-center justify-center p-4 text-center"
                            style={{
                              boxShadow:
                                "6px 6px 12px var(--neu-shadow-dark), -6px -6px 12px var(--neu-shadow-light)",
                            }}
                          >
                            <Trash2 className="w-10 h-10 mb-3 text-red-400" />
                            <p
                              className="text-sm font-bold mb-1"
                              style={{ color: theme.primaryText }}
                            >
                              Delete this story?
                            </p>
                            <p
                              className="text-xs mb-4 line-clamp-2"
                              style={{ color: theme.secondaryText }}
                            >
                              "{story.title}"
                            </p>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={handleCancelDelete}
                                disabled={isThisDeleting}
                                className="neu-btn px-4 py-2 text-sm font-bold gap-1 inline-flex items-center"
                                style={{ color: theme.secondaryText }}
                              >
                                <X className="w-4 h-4" />
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={handleConfirmDelete}
                                disabled={isThisDeleting}
                                className="px-4 py-2 text-sm font-bold rounded-xl text-white gap-1 inline-flex items-center transition-all hover:scale-105"
                                style={{
                                  backgroundColor: isThisDeleting
                                    ? "#ccc"
                                    : "#EF4444",
                                }}
                              >
                                {isThisDeleting ? (
                                  <Loader
                                    className="w-4 h-4"
                                    style={{
                                      animation: "spin 1s linear infinite",
                                    }}
                                  />
                                ) : (
                                  <Trash2 className="w-4 h-4" />
                                )}
                                {isThisDeleting ? "Deleting..." : "Delete"}
                              </button>
                            </div>
                          </div>
                        )}

                        <a
                          href={href}
                          className="neu-flat block h-full hover:scale-[1.02] transition-transform duration-300 group"
                          style={{
                            borderRadius: "28px",
                            boxShadow:
                              "6px 6px 12px var(--neu-shadow-dark), -6px -6px 12px var(--neu-shadow-light)",
                          }}
                        >
                          <div
                            className="bg-transparent flex flex-col h-full min-h-[300px] sm:min-h-[320px]"
                            style={{ borderRadius: "28px", overflow: "hidden" }}
                          >
                            <div className={coverClassName}>
                              {hasCover ? (
                                <img
                                  src={story.cover_image_url}
                                  alt={story.title}
                                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center">
                                  <Book
                                    className="w-14 h-14"
                                    style={{ color: theme.secondaryText }}
                                  />
                                </div>
                              )}
                            </div>

                            <div className="p-4 flex-1 flex flex-col">
                              <h3
                                className="text-base font-bold mb-2 line-clamp-2"
                                style={{ color: theme.primaryText }}
                              >
                                {story.title}
                              </h3>

                              <div className="space-y-1 text-[13px] text-[#6b7a8f]">
                                <p className="flex items-center gap-2">
                                  <span className="font-semibold">
                                    Character:
                                  </span>
                                  <span className="truncate">
                                    {story.character_name}
                                  </span>
                                </p>
                                <p className="flex items-center gap-2">
                                  <span className="font-semibold">Lesson:</span>
                                  <span className="truncate">
                                    {story.lesson_title}
                                  </span>
                                </p>
                                <p className={voiceRowClassName}>
                                  <span className="font-semibold">Voice:</span>
                                  <span className="truncate">{voiceText}</span>
                                </p>
                              </div>

                              <div className="mt-auto pt-3 border-t border-[#d8e4f0] flex items-center justify-between">
                                <span
                                  className="text-sm font-semibold group-hover:text-[#5a7a95] flex items-center gap-2"
                                  style={{ color: theme.secondaryText }}
                                >
                                  Read Story
                                  <Sparkles className="w-4 h-4" />
                                </span>

                                <button
                                  type="button"
                                  onClick={(e) =>
                                    handleDeleteClick(e, story.id)
                                  }
                                  className="p-2 rounded-full hover:bg-red-50 transition-colors opacity-0 group-hover:opacity-100"
                                  title="Delete story"
                                  aria-label="Delete story"
                                >
                                  <Trash2 className="w-4 h-4 text-red-400 hover:text-red-600" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </a>
                      </div>
                    );
                  })}
                </div>

                {showPager ? (
                  <div className="flex items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={goPrev}
                      disabled={pageIndex === 0}
                      className="neu-btn px-3 py-2 inline-flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
                      style={{ color: theme.secondaryText }}
                      aria-label="Previous page"
                    >
                      <ChevronLeft className="w-5 h-5" />
                      <span className="hidden sm:inline">Prev</span>
                    </button>

                    <div
                      className="neu-flat px-3 py-2 text-sm font-bold"
                      style={{ color: theme.secondaryText }}
                      aria-label="Current page"
                    >
                      {pageIndex + 1} / {totalPages}
                    </div>

                    <button
                      type="button"
                      onClick={goNext}
                      disabled={pageIndex >= totalPages - 1}
                      className="neu-btn px-3 py-2 inline-flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
                      style={{ color: theme.secondaryText }}
                      aria-label="Next page"
                    >
                      <span className="hidden sm:inline">Next</span>
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
