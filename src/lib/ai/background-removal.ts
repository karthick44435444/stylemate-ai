import { ProviderNotConfiguredError, ProviderRequestError } from "./errors";
import { getActiveBgRemovalProvider } from "./providers";

export interface BackgroundRemovalResult {
  pngBuffer: Buffer;
  contentType: "image/png";
  provider: string;
}

/**
 * Calls a real segmentation / background-removal provider to produce a transparent PNG.
 * Never simulates background removal with an LLM or CSS mask.
 */
export async function removeBackground(input: {
  imageBuffer: Buffer;
  fileName: string;
  mimeType: string;
  imageUrl?: string;
}): Promise<BackgroundRemovalResult> {
  const provider = getActiveBgRemovalProvider();

  if (provider === "bria") {
    const apiKey = (process.env.BRIA_API_KEY ?? process.env.REMOVEBG_API_KEY)?.trim().replace(/^["']|["']$/g, "");
    if (!apiKey || apiKey.includes("your-bria-api-key") || apiKey.includes("your-removebg-api-key")) {
      throw new ProviderNotConfiguredError("Bria AI", ["BRIA_API_KEY"]);
    }

    const rawBase64 = input.imageBuffer.toString("base64").replace(/^data:[^;]+;base64,/, "");
    const imageInput = input.imageUrl ?? rawBase64;
    const res = await fetch("https://engine.prod.bria-api.com/v2/image/edit/remove_background", {
      method: "POST",
      headers: {
        api_token: apiKey,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        image: imageInput,
        sync: true
      })
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new ProviderRequestError(
        "Bria AI",
        `Segmentation failed (${res.status}): ${errText.replace(/\s+/g, " ").trim().slice(0, 220)}`,
        res.status
      );
    }

    let data = (await res.json()) as {
      result?: { image_url?: string };
      result_url?: string;
      status?: string;
      status_url?: string;
      error?: string;
    };

    // Handle async 202 polling if Bria returns a status_url instead of immediate result
    const statusUrl = data.status_url;
    if (!data.result?.image_url && !data.result_url && statusUrl) {
      for (let attempt = 0; attempt < 15; attempt++) {
        await new Promise((r) => setTimeout(r, 1500));
        const pollRes = await fetch(statusUrl, {
          headers: { api_token: apiKey }
        });
        if (!pollRes.ok) continue;
        data = (await pollRes.json()) as typeof data;
        if (data.status === "COMPLETED" || data.result?.image_url || data.result_url) break;
        if (data.status === "ERROR") {
          throw new ProviderRequestError("Bria AI", data.error ?? "Background removal job failed.");
        }
      }
    }

    const outUrl = data.result?.image_url ?? data.result_url;
    if (!outUrl) {
      throw new ProviderRequestError("Bria AI", "Provider did not return a segmented image URL.");
    }

    const imgRes = await fetch(outUrl);
    if (!imgRes.ok) {
      throw new ProviderRequestError("Bria AI", "Failed to download segmented PNG output.");
    }

    return {
      pngBuffer: Buffer.from(await imgRes.arrayBuffer()),
      contentType: "image/png",
      provider: "bria:rmbg"
    };
  }

  if (provider === "removebg") {
    const apiKey = process.env.REMOVEBG_API_KEY?.trim().replace(/^["']|["']$/g, "");
    if (!apiKey || apiKey.includes("your-removebg-api-key")) {
      throw new ProviderNotConfiguredError("Remove.bg", ["REMOVEBG_API_KEY"]);
    }

    const form = new FormData();
    const blob = new Blob([new Uint8Array(input.imageBuffer)], { type: input.mimeType });
    form.append("image_file", blob, input.fileName);
    form.append("size", "auto");
    form.append("format", "png");

    const res = await fetch("https://api.remove.bg/v1.0/removebg", {
      method: "POST",
      headers: { "X-Api-Key": apiKey },
      body: form
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new ProviderRequestError("Remove.bg", `Segmentation failed (${res.status}): ${errText.slice(0, 180)}`, res.status);
    }

    const arrayBuf = await res.arrayBuffer();
    return {
      pngBuffer: Buffer.from(arrayBuf),
      contentType: "image/png",
      provider: "removebg"
    };
  }

  if (provider === "fal") {
    const falKey = process.env.FAL_KEY;
    if (!falKey || falKey.includes("your-fal-api-key")) {
      throw new ProviderNotConfiguredError("fal.ai Background Removal", ["FAL_KEY"]);
    }

    const dataUri = `data:${input.mimeType};base64,${input.imageBuffer.toString("base64")}`;
    const res = await fetch("https://fal.run/fal-ai/birefnet", {
      method: "POST",
      headers: {
        Authorization: `Key ${falKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ image_url: input.imageUrl ?? dataUri, output_format: "png" })
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new ProviderRequestError("fal.ai BiRefNet", `Segmentation failed (${res.status}): ${errText.slice(0, 180)}`, res.status);
    }

    const data = (await res.json()) as { image?: { url?: string } };
    const outUrl = data.image?.url;
    if (!outUrl) {
      throw new ProviderRequestError("fal.ai BiRefNet", "Provider did not return a segmented image URL.");
    }

    const imgRes = await fetch(outUrl);
    if (!imgRes.ok) {
      throw new ProviderRequestError("fal.ai BiRefNet", "Failed to download segmented PNG output.");
    }
    return {
      pngBuffer: Buffer.from(await imgRes.arrayBuffer()),
      contentType: "image/png",
      provider: "fal:birefnet"
    };
  }

  // Replicate adapter
  const token = process.env.REPLICATE_API_TOKEN;
  if (!token || token.includes("your-replicate-api-token")) {
    throw new ProviderNotConfiguredError("Replicate Background Removal", ["REPLICATE_API_TOKEN"]);
  }

  const dataUri = `data:${input.mimeType};base64,${input.imageBuffer.toString("base64")}`;
  const createRes = await fetch("https://api.replicate.com/v1/predictions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Prefer: "wait"
    },
    body: JSON.stringify({
      version: "fb8af171cfa1616ddcf1242c093f9c46bcada5ad4cf6f2fbe8b81b330ec5c003",
      input: { image: input.imageUrl ?? dataUri }
    })
  });

  if (!createRes.ok) {
    const errText = await createRes.text().catch(() => "");
    throw new ProviderRequestError("Replicate", `Segmentation failed (${createRes.status}): ${errText.slice(0, 180)}`, createRes.status);
  }

  const pred = (await createRes.json()) as { output?: string | null; status?: string; error?: string };
  if (!pred.output) {
    throw new ProviderRequestError("Replicate", pred.error ?? `Unexpected prediction status: ${pred.status ?? "unknown"}`);
  }

  const imgRes = await fetch(pred.output);
  if (!imgRes.ok) {
    throw new ProviderRequestError("Replicate", "Failed to download segmented PNG output.");
  }

  return {
    pngBuffer: Buffer.from(await imgRes.arrayBuffer()),
    contentType: "image/png",
    provider: "replicate:rembg"
  };
}
