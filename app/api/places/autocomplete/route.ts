import { NextRequest } from "next/server";

export const runtime = "nodejs";
const GOOGLE_PLACES = "https://places.googleapis.com/v1";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (query.length < 3 || query.length > 160) return Response.json({ suggestions: [] });
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) return Response.json({ error: "Global place search is not configured yet. Add GOOGLE_MAPS_API_KEY to the server environment." }, { status: 503 });
  const response = await fetch(`${GOOGLE_PLACES}/places:autocomplete`, {
    method: "POST", headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key, "X-Goog-FieldMask": "suggestions.placePrediction.placeId,suggestions.placePrediction.text.text,suggestions.placePrediction.structuredFormat.mainText.text,suggestions.placePrediction.structuredFormat.secondaryText.text,suggestions.placePrediction.types" },
    body: JSON.stringify({ input: query }), cache: "no-store",
  });
  if (!response.ok) return Response.json({ error: "The place provider could not complete this search." }, { status: 502 });
  const data = await response.json();
  const suggestions = (data.suggestions ?? []).flatMap((item: any) => item.placePrediction ? [{ placeId: item.placePrediction.placeId, name: item.placePrediction.structuredFormat?.mainText?.text ?? item.placePrediction.text?.text ?? "", address: item.placePrediction.structuredFormat?.secondaryText?.text ?? "", types: item.placePrediction.types ?? [] }] : []);
  return Response.json({ suggestions });
}
