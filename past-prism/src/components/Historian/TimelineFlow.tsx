// TimelineFlow.tsx
import React, { useCallback, useEffect, useState } from 'react';

import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  Edge,
  Node,
  Position,
  useReactFlow,
  ReactFlowProvider,
} from '@xyflow/react';
import { Handle } from '@xyflow/react';
import { Clock, MapPin, Users } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
// ...existing code...

import '@xyflow/react/dist/style.css';

interface EventNodeData {
  title: string;
  date?: string;
  description?: string;
  people?: string;
  location?: string;
  category: 'major' | 'minor' | 'cause' | 'effect' | 'root' | 'child';
}

const EventNode = ({ data }: { data: EventNodeData }) => {
  const categoryStyles = {
    root: 'bg-gradient-to-br from-indigo-600 to-indigo-400 text-white border-indigo-600',
    major: 'bg-gradient-to-br from-historical-primary to-historical-secondary text-white border-historical-primary',
    minor: 'bg-gradient-to-br from-historical-accent to-accent text-foreground border-historical-accent',
    cause: 'bg-gradient-to-br from-orange-500 to-red-500 text-white border-orange-500',
    effect: 'bg-gradient-to-br from-green-500 to-emerald-500 text-white border-green-500',
    child: 'bg-gradient-to-br from-purple-500 to-pink-500 text-white border-purple-500',
  };

  return (
    <Card
      className={`w-80 shadow-lg transition-all duration-300 hover:shadow-xl ${
        categoryStyles[data.category] || categoryStyles.child
      } border-2`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="w-3 h-3 bg-white border-2 border-gray-400"
      />
      <Handle
        type="source"
        position={Position.Right}
        className="w-3 h-3 bg-white border-2 border-gray-400"
      />

      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <CardTitle className="text-lg font-bold leading-tight">{data.title}</CardTitle>
          <Badge variant="outline" className="ml-2 text-xs bg-white/20">
            {data.category}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {data.description && <p className="text-sm opacity-90 line-clamp-3">{data.description}</p>}

        <div className="space-y-2">
          {data.date && (
            <div className="flex items-center gap-2 text-xs opacity-80">
              <Clock className="h-3 w-3" />
              <span>{data.date}</span>
            </div>
          )}
          {data.location && (
            <div className="flex items-center gap-2 text-xs opacity-80">
              <MapPin className="h-3 w-3" />
              <span>{data.location}</span>
            </div>
          )}
          {data.people && (
            <div className="flex items-center gap-2 text-xs opacity-80">
              <Users className="h-3 w-3" />
              <span>{data.people}</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

interface TimelineFlowProps {
  searchQuery?: string; // This will be the Gemini-generated mindmap JSON string
}

const nodeTypes = {
  event: EventNode,
};

const TimelineFlowInner = ({ searchQuery }: TimelineFlowProps) => {
  const { setCenter } = useReactFlow();
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [selectedNode, setSelectedNode] = useState<EventNodeData | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsText, setDetailsText] = useState<string | null>(null);
  const [doubt, setDoubt] = useState("");
  const [doubtHistory, setDoubtHistory] = useState<{ question: string; answer: string; loading: boolean }[]>([]);

  useEffect(() => {
    if (!searchQuery) {
      setNodes([]);
      setEdges([]);
      return;
    }

    try {
      const mindmap = JSON.parse(searchQuery);

      // Group nodes by date
      const groupedByDate = (mindmap.nodes || []).reduce((acc: any, node: any) => {
        const date = node.date || 'Undated';
        if (!acc[date]) acc[date] = [];
        acc[date].push(node);
        return acc;
      }, {});

      // Sort dates chronologically (Undated last)
      const sortedDates = Object.keys(groupedByDate).sort((a, b) => {
        if (a === 'Undated') return 1;
        if (b === 'Undated') return -1;
        return new Date(a).getTime() - new Date(b).getTime();
      });

      // Flatten grouped nodes and assign positions for horizontal timeline
      const horizontalSpacing = 350;
      const verticalSpacing = 180;
      const startX = 100;
      const startY = 250;
      const parsedNodes = sortedDates.flatMap((date, dateIndex) => {
        return groupedByDate[date].map((node: any, index: number) => ({
          id: node.id,
          type: 'event',
          position: {
            x: startX + dateIndex * horizontalSpacing,
            y: startY + index * verticalSpacing,
          },
          data: {
            title: node.title || node.label || 'Untitled',
            category: node.category || 'child',
            description: node.description,
            date: node.date,
            location: node.location,
            people: node.people,
          },
        }));
      });

      // Create edges between consecutive nodes by date
      let autoEdges: Edge[] = [];
      for (let i = 0; i < parsedNodes.length - 1; i++) {
        autoEdges.push({
          id: `auto-${parsedNodes[i].id}->${parsedNodes[i + 1].id}`,
          source: parsedNodes[i].id,
          target: parsedNodes[i + 1].id,
          type: 'smoothstep',
          animated: false,
          style: { stroke: 'hsl(var(--historical-accent))', strokeWidth: 2 },
        });
      }

      // Merge with mindmap edges, dedupe
      const uniqueEdges = new Set();
      const parsedEdges = [
        ...(mindmap.edges || []).map((edge: any) => {
          const edgeKey = `${edge.source}->${edge.target}`;
          if (uniqueEdges.has(edgeKey)) {
            return null; // Skip duplicate edges
          }
          uniqueEdges.add(edgeKey);
          return {
            id: edge.id,
            source: edge.source,
            target: edge.target,
            type: 'smoothstep',
            animated: true,
            style: { stroke: 'hsl(var(--historical-primary))', strokeWidth: 3 },
          };
        }),
        ...autoEdges,
      ].filter(Boolean);

      setNodes(parsedNodes);
      setEdges(parsedEdges);
    } catch (e) {
      console.error('❌ Error parsing mindmap JSON:', e);
      setNodes([]);
      setEdges([]);
    }
  }, [searchQuery]);

  const onConnect = useCallback(
    (params: Connection) => setEdges((eds) => addEdge(params, eds)),
    [setEdges]
  );

  const onNodeClick = useCallback(
    (event: React.MouseEvent, node: Node) => {
      setCenter(node.position.x, node.position.y, { duration: 800, zoom: 1.2 });
    },
    [setCenter]
  );

  return (
    <>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={(event, node) => {
          setCenter(node.position.x, node.position.y, { duration: 800, zoom: 1.2 });
          setSelectedNode(node.data as EventNodeData);
          setShowDetails(false);
        }}
        nodeTypes={nodeTypes}
        fitView
        attributionPosition="bottom-left"
        style={{ backgroundColor: 'transparent' }}
      >
        <Controls
          className="bg-card border border-border rounded-lg shadow-lg"
          showZoom={true}
          showFitView={true}
          showInteractive={true}
        />
        <MiniMap
          className="bg-card border border-border rounded-lg shadow-lg"
          nodeColor={(node) => {
            const data = node.data as unknown as EventNodeData;
            switch (data.category) {
              case 'major':
                return 'hsl(var(--historical-primary))';
              case 'cause':
                return 'orange';
              case 'effect':
                return 'green';
              case 'root':
                return 'indigo';
              case 'child':
                return 'purple';
              default:
                return 'hsl(var(--historical-accent))';
            }
          }}
        />
        <Background variant={'lines' as any} gap={20} size={1} color="hsl(var(--border))" />
      </ReactFlow>
      {/* Details panel below timeline, shown only when a node is selected */}
      {selectedNode && (
        <div className="w-full p-4 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 shadow-lg mt-2">
          <div className="font-bold text-lg mb-1 text-gray-900 dark:text-white">{selectedNode.title}</div>
          <div className="mb-2 text-sm text-gray-600 dark:text-gray-400">{selectedNode.date} {selectedNode.location && `| ${selectedNode.location}`}</div>
          {!showDetails ? (
            <button
              className="text-blue-600 underline text-sm"
              onClick={async () => {
                setShowDetails(true);
                setDetailsLoading(true);
                setDetailsText(null);
                try {
                  const res = await fetch("/node_details", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ node: selectedNode })
                  });
                  const data = await res.json();
                  setDetailsText(data.details || data.error || "No details available.");
                } catch (err) {
                  setDetailsText("Error fetching details.");
                }
                setDetailsLoading(false);
              }}
            >
              More Detail ?
            </button>
          ) : (
            <>
              {detailsLoading ? (
                <div className="mb-2 text-muted-foreground">Loading more details...</div>
              ) : (
                <div className="mb-2">{detailsText}</div>
              )}
              {selectedNode.people && <div className="mb-2 text-xs">People: {selectedNode.people}</div>}
            </>
          )}
        </div>
      )}
      {/* Doubt bar below details */}
      <div className="w-full p-4 bg-background border-t border-border flex gap-2 items-center">
        <input
          type="text"
          className="flex-1 border rounded px-2 py-1"
          placeholder="Ask a doubt about this event..."
          value={doubt}
          onChange={e => setDoubt(e.target.value)}
        />
        <button
          className="bg-historical-primary text-white px-4 py-1 rounded"
          onClick={async () => {
            if (doubt.trim() && selectedNode) {
              setDoubtHistory([...doubtHistory, { question: doubt, answer: '', loading: true }]);
              const currentIndex = doubtHistory.length;
              setDoubt("");
              try {
                const res = await fetch("/ask_doubt", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ doubt, context: JSON.stringify(selectedNode) })
                });
                const data = await res.json();
                setDoubtHistory(prev => prev.map((item, idx) => idx === currentIndex ? { ...item, answer: data.answer || data.error || "No answer.", loading: false } : item));
              } catch (err) {
                setDoubtHistory(prev => prev.map((item, idx) => idx === currentIndex ? { ...item, answer: "Error querying Gemini.", loading: false } : item));
              }
            }
          }}
        >Ask</button>
      </div>
      {doubtHistory.length > 0 && (
        <div className="w-full p-4 bg-card border-t border-border">
          <div className="font-semibold mb-2">Your doubts:</div>
          <ul className="list-disc pl-5">
            {doubtHistory.map((d, i) => (
              <li key={i}>
                <div className="font-medium">{d.question}</div>
                {d.loading ? (
                  <div className="text-xs text-muted-foreground">Querying Gemini...</div>
                ) : (
                  <div className="text-xs text-green-700">{d.answer}</div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
};

export const TimelineFlow = ({ searchQuery }: TimelineFlowProps) => {
  return (
    <div className="w-full h-[600px] bg-gradient-to-br from-background to-historical-muted/30 rounded-xl border border-border shadow-lg overflow-hidden">
      <ReactFlowProvider>
        <TimelineFlowInner searchQuery={searchQuery} />
      </ReactFlowProvider>
    </div>
  );
};