/**
 * artStylePrompts.js
 *
 * Maps artStyle preference IDs to image generation prompt text.
 * Used by both the Cartoonist (single + batch) and the story architect
 * to ensure consistent illustration style across the app.
 */

const ART_STYLE_PROMPTS = {
  watercolor:
    "Watercolor children's storybook illustration, whimsical and magical, soft pastel colors, hand-painted feel, dreamy watercolor painting, gentle soft edges, warm lighting, painted texture, storybook quality.",
  cartoon:
    "Bright, colorful cartoon illustration, bold outlines, vivid flat colors, playful and expressive characters, smooth cel-shaded style, fun and energetic, modern children's cartoon quality.",
  realistic:
    "Realistic children's book illustration, detailed and lifelike rendering, natural lighting, rich textures and materials, photorealistic but warm and inviting, gentle and child-friendly atmosphere.",
  pixel:
    "Pixel art illustration, retro 16-bit style, chunky colorful pixels, vibrant palette, nostalgic video game aesthetic, cute character sprites, clean pixel-perfect details.",
  crayon:
    "Crayon drawing illustration, childlike and charming, waxy crayon texture, bold uneven strokes, bright primary colors, hand-drawn imperfect lines, playful kindergarten art style.",
  paper_cutout:
    "Paper cutout illustration, layered paper craft style, torn and cut paper edges, textured cardstock, shadows between layers, collage-like depth, colorful construction paper aesthetic.",
  storybook_classic:
    "Classic golden-age storybook illustration, detailed ink linework with soft color washes, vintage children's book aesthetic, reminiscent of Beatrix Potter or Maurice Sendak, warm nostalgic charm.",
  anime:
    "Anime / manga style illustration, large expressive eyes, soft pastel color palette, clean linework, cute kawaii aesthetic, gentle shading, Japanese animation inspired, child-friendly.",
  oil_painting:
    "Oil painting illustration, rich impasto brushstrokes, deep vibrant colors, textured canvas feel, warm golden lighting, classical painting technique adapted for children's storytelling.",
  pencil_sketch:
    "Pencil sketch illustration, soft graphite shading, delicate hand-drawn linework, gentle cross-hatching, warm paper texture, artistic and intimate, with subtle color accents.",
  clay_3d:
    "3D clay / claymation style illustration, sculpted rounded characters, smooth matte clay texture, soft studio lighting, stop-motion animation aesthetic, playful and tactile, Pixar-inspired warmth.",
  pop_art:
    "Pop art illustration, bold primary colors, Ben-Day dots, thick black outlines, comic book inspired, high contrast, energetic and eye-catching, Roy Lichtenstein meets children's art.",
  flat_vector:
    "Flat vector illustration, clean geometric shapes, modern minimal design, bold solid colors, no gradients, sharp edges, contemporary digital art style, friendly and approachable.",
  collage:
    "Collage / mixed media illustration, torn paper textures, fabric swatches, stamps, vintage ephemera, layered mixed materials, Eric Carle inspired, textured and tactile.",
  gouache:
    "Gouache painting illustration, opaque matte colors, smooth even coverage, rich saturated hues, slightly chalky texture, modern children's book quality, warm and inviting.",
  pastel_chalk:
    "Pastel and chalk illustration, soft powdery texture, blended dreamy colors, gentle smudged edges, warm diffused lighting, ethereal and delicate, rainbow palette.",
  woodblock:
    "Woodblock print illustration, bold carved linework, limited color palette, visible wood grain texture, Japanese ukiyo-e inspired, flat perspective, handcrafted artisanal quality.",
  retro_vintage:
    "Retro vintage illustration, 1950s-60s children's book aesthetic, limited muted color palette, halftone printing texture, mid-century modern design, nostalgic and charming.",
  fantasy_painterly:
    "Fantasy painterly illustration, epic digital painting, rich atmospheric lighting, magical glowing elements, detailed fantasy environments, lush colors, concept art quality adapted for children.",
  line_art:
    "Line art / ink illustration, elegant clean linework, black ink on white, minimal color accents, fine pen strokes, detailed yet uncluttered, sophisticated children's book style.",
};

/**
 * Get the full illustration style prompt for an artStyle ID.
 * Falls back to watercolor if the ID is unknown.
 */
export function getArtStylePrompt(artStyleId) {
  if (!artStyleId || typeof artStyleId !== "string") {
    return ART_STYLE_PROMPTS.watercolor;
  }
  return ART_STYLE_PROMPTS[artStyleId] || ART_STYLE_PROMPTS.watercolor;
}

/**
 * Get a short label for an artStyle ID (for system prompts / metadata).
 */
export function getArtStyleLabel(artStyleId) {
  const labels = {
    watercolor: "watercolor",
    cartoon: "cartoon",
    realistic: "realistic",
    pixel: "pixel art",
    crayon: "crayon drawing",
    paper_cutout: "paper cutout",
    storybook_classic: "classic storybook",
    anime: "anime / manga",
    oil_painting: "oil painting",
    pencil_sketch: "pencil sketch",
    clay_3d: "3D clay / claymation",
    pop_art: "pop art",
    flat_vector: "flat vector",
    collage: "collage / mixed media",
    gouache: "gouache",
    pastel_chalk: "pastel / chalk",
    woodblock: "woodblock print",
    retro_vintage: "retro vintage",
    fantasy_painterly: "fantasy painterly",
    line_art: "line art / ink",
  };
  return labels[artStyleId] || "watercolor";
}

export default ART_STYLE_PROMPTS;
