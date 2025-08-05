export interface QueryRequest {
  query: string;
}

export interface QueryResponse {
  nodes?: Array<{
    id: string;
    title?: string;
    label?: string;
    category?: 'major' | 'minor' | 'cause' | 'effect' | 'root' | 'child';
    description?: string;
    date?: string;
    location?: string;
    people?: string;
    position?: { x: number; y: number };
  }>;
  edges?: Array<{
    id: string;
    source: string;
    target: string;
  }>;
  raw?: string;
  error?: string;
}

const BASE_URL = 'http://127.0.0.1:5001';

export const queryMindmap = async (query: string): Promise<QueryResponse> => {
  try {
    const response = await fetch(`${BASE_URL}/query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }

    const rawText = await response.text();

    // Parse the plain text response into nodes and edges
    const [nodesSection, edgesSection] = rawText.split('Edges:');

    const nodes = nodesSection
      .replace('Nodes:', '')
      .trim()
      .split('\n')
      .filter(Boolean)
      .map((line) => {
        const [id, rest] = line.split('. ', 2);
        if (!rest) return null;
        const titleMatch = rest.match(/^(.+?) \((.*)\)$/);
        if (!titleMatch) return null;
        const title = titleMatch[1];
        const detailsRaw = titleMatch[2];
        const detailsObj: any = {};
        detailsRaw.split(', ').forEach((kv) => {
          const [k, ...v] = kv.split(': ');
          if (k && v.length) {
            const key = k.trim().toLowerCase();
            let value = v.join(':').trim();
            if (key === 'category') value = value.toLowerCase();
            detailsObj[key] = value;
          }
        });
        return {
          id: id.trim(),
          title: title.trim(),
          category: detailsObj.category || 'child',
          description: detailsObj.description,
          date: detailsObj.date,
          location: detailsObj.location,
          people: detailsObj.people,
        };
      })
      .filter(Boolean);

    const edges = edgesSection
      .trim()
      .split('\n')
      .filter(Boolean)
      .map((line) => {
        if (!line.includes('->')) return null;
        const [source, target] = line.split(' -> ');
        return {
          id: `e${source.trim()}-${target.trim()}`,
          source: source.trim(),
          target: target.trim(),
        };
      })
      .filter(Boolean);

    return { nodes, edges, raw: rawText };
  } catch (error) {
    console.error('Error querying mindmap:', error);
    throw new Error('Failed to connect to backend or invalid response');
  }
};