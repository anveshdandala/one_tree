import { auth } from "@clerk/nextjs/server";
import HomeGraph from "./GraphEditorPage";

export default async function GraphPage() {
  const { userId, getToken } = await auth();

  if (!userId) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas-bg text-canvas-text font-mono text-xs uppercase">
        <span>Not signed in. Please sign in to view your graph.</span>
      </div>
    );
  }

  const token = await getToken();
  let branches = [];
  let edges = [];

  try {
    const [branchesRes, edgesRes] = await Promise.all([
      fetch(`${process.env.API_URL}/api/branches`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      }),
      fetch(`${process.env.API_URL}/api/edges`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      }),
    ]);

    if (branchesRes.ok) {
      const data = await branchesRes.json();
      if (Array.isArray(data)) {
        branches = data;
      }
    } else {
      console.error("Failed to fetch branches. Status:", branchesRes.status);
    }

    if (edgesRes.ok) {
      const edgeData = await edgesRes.json();
      if (Array.isArray(edgeData)) {
        edges = edgeData;
      }
    }
  } catch (error) {
    console.error("Error fetching graph data on server page:", error);
  }

  return <HomeGraph branches={branches} edges={edges} />;
}
