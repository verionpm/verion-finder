import type { Metadata } from "next";

import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = {
  title: "Image Search",
  description:
    "Image search will accept a photo later. Uploads are not accepted yet.",
};

export default function ImageSearchPage() {
  return (
    <ComingSoon
      title="Image Search"
      description="This is where you will upload a photo to look for similar products. The page is a placeholder. Uploads are not accepted, and no image is stored or analyzed."
    />
  );
}
