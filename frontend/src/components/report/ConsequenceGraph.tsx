import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";

type NodeType = {
  id: string;
  label: string;
  type: "root" | "signal" | "risk" | "consequence";
  level: number;
  evidence?: any;
};

type EdgeType = {
  from: string;
  to: string;
};

type Props = {
  graph: {
    nodes: NodeType[];
    edges: EdgeType[];
  };
  fileName?: string;
};

const ICONS: Record<string, string> = {
  face: "M-6,-6 a6,6 0 1,0 12,0 a6,6 0 1,0 -12,0 M-9,8 c0,-4 4,-6 9,-6 s9,2 9,6",
  id: "M-10,-7 h20 v14 h-20 z M-6,-3 h4 M-6,1 h8 M-6,4 h12",
  location: "M0,-10 c-4,0 -7,3 -7,7 c0,5 7,13 7,13 s7,-8 7,-13 c0,-4 -3,-7 -7,-7 M0,-1 a2,2 0 1,1 0,-4 a2,2 0 0,1 0,4",
  camera: "M0,-8 a8,8 0 1,0 0,16 a8,8 0 1,0 0,-16 M0,-4 a4,4 0 1,1 0,8 a4,4 0 0,1 0,-8 M-8,0 h3 M8,0 h-3 M0,-8 v3 M0,8 v-3",
  financial: "M-10,-6 h20 v12 h-20 z M-10,0 h20 M6,3 h2",
  shield: "M0,-10 l8,3 v6 c0,5 -8,9 -8,9 s-8,-4 -8,-9 v-6 z",
  warning: "M0,-9 l10,16 h-20 z M0,-4 v4 M0,2 v1",
  generic: "M-6,-6 h12 v12 h-12 z"
};

const getIconType = (label: string): string => {
  const l = label.toLowerCase();
  if (l.includes("face")) return "face";
  if (l.includes("passport") || l.includes("aadhaar") || l.includes("id") || l.includes("card") || l.includes("tax")) return "id";
  if (l.includes("location") || l.includes("geo") || l.includes("track")) return "location";
  if (l.includes("camera") || l.includes("metadata") || l.includes("exif")) return "camera";
  if (l.includes("fraud") || l.includes("financial") || l.includes("money") || l.includes("leakage")) return "financial";
  if (l.includes("theft") || l.includes("security") || l.includes("privacy") || l.includes("reputation")) return "shield";
  return "generic";
};

export default function ConsequenceGraph({ graph, fileName }: Props) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [isDark, setIsDark] = useState(document.documentElement.classList.contains('dark'));

  useEffect(() => {
    const observer = new MutationObserver(() => setIsDark(document.documentElement.classList.contains('dark')));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!graph?.nodes?.length || !svgRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const width = 1000;
    const nodesByLevel = d3.group(graph.nodes, (d) => d.level);
    const maxNodesInColumn = Math.max(...Array.from(nodesByLevel.values()).map(g => g.length));
    const calculatedHeight = Math.max(600, maxNodesInColumn * 110);

    const defs = svg.append("defs");

    // Extreme Glow Filters for high contrast in dark mode
    const createGlow = (id: string, color: string, stdDev: string = "4") => {
      const filter = defs.append("filter").attr("id", id).attr("x", "-200%").attr("y", "-200%").attr("width", "500%").attr("height", "500%");
      filter.append("feGaussianBlur").attr("stdDeviation", stdDev).attr("result", "blur");
      filter.append("feComposite").attr("in", "SourceGraphic").attr("in2", "blur").attr("operator", "over");
    };
    createGlow("cyan-glow", "#00ffff", "6");
    createGlow("red-glow", "#ff0000", "7");
    createGlow("white-glow", "#ffffff", "3");

    const levelX: Record<number, number> = { 0: width - 150, 1: width - 420, 2: width - 720, 3: width - 950 };

    const positionedNodes = graph.nodes.map((node) => {
      const siblings = nodesByLevel.get(node.level) || [];
      const index = siblings.findIndex((n) => n.id === node.id);

      // Override label for root node with filename if provided
      let displayLabel = node.label;
      if (node.type === "root" && fileName) {
        displayLabel = fileName;
      }

      return { ...node, label: displayLabel, x: levelX[node.level], y: calculatedHeight / 2 - (siblings.length - 1) * 55 + index * 110 };
    });

    const nodeMap = new Map(positionedNodes.map((n) => [n.id, n]));
    const links = graph.edges.map((e) => ({ source: nodeMap.get(e.from)!, target: nodeMap.get(e.to)! })).filter((l) => l.source && l.target);

    const g = svg.append("g");
    const zoom = d3.zoom<SVGSVGElement, unknown>().scaleExtent([0.3, 3]).on("zoom", (e) => g.attr("transform", e.transform));
    svg.call(zoom);

    // ENERGY STREAMS (Animated Data Flow)
    links.forEach((l) => {
      const isRiskPath = l.target.type === "risk" || l.target.type === "consequence" || l.target.level >= 2;
      const color = isRiskPath ? "#ff0000" : "#00ffff";

      // 1. Base aura line
      g.append("path")
        .attr("d", () => {
          const midX = (l.source.x + l.target.x) / 2;
          return `M ${l.source.x},${l.source.y} C ${midX},${l.source.y} ${midX},${l.target.y} ${l.target.x},${l.target.y}`;
        })
        .attr("fill", "none")
        .attr("stroke", color)
        .attr("stroke-width", 2.5) // Slightly thinner
        .attr("stroke-opacity", 0.3) // More subtle
        .style("filter", "none");

      // 2. Core line
      const path = g.append("path")
        .attr("d", () => {
          const midX = (l.source.x + l.target.x) / 2;
          return `M ${l.source.x},${l.source.y} C ${midX},${l.source.y} ${midX},${l.target.y} ${l.target.x},${l.target.y}`;
        })
        .attr("fill", "none")
        .attr("stroke", color)
        .attr("stroke-width", 1)
        .attr("stroke-opacity", 0.5);

      // Multiple Energy Particles per stream
      [0, 1].forEach((delay) => {
        const particle = g.append("circle")
          .attr("r", isRiskPath ? 3 : 2.5) // Smaller particles
          .attr("fill", color)
          .style("filter", `url(#${isRiskPath ? "red" : "cyan"}-glow)`);

        const length = (path.node() as SVGPathElement).getTotalLength();
        function animate() {
          particle.transition().duration(2500).delay(l.target.level * 200 + (delay * 1200)).ease(d3.easeLinear)
            .attrTween("transform", () => (t) => {
              const p = (path.node() as SVGPathElement).getPointAtLength(t * length);
              return `translate(${p.x},${p.y})`;
            }).on("end", animate);
        }
        animate();
      });
    });

    // NODES
    const node = g.append("g").selectAll("g").data(positionedNodes).enter().append("g").attr("transform", (d) => `translate(${d.x},${d.y})`).style("cursor", "pointer");

    node.each(function(d) {
      const el = d3.select(this);
      const iconType = getIconType(d.label);

      if (d.type === "root") {
        el.append("rect").attr("x", -25).attr("y", -25).attr("width", 50).attr("height", 50).attr("rx", 8).attr("fill", isDark ? "rgba(0,255,255,0.1)" : "#ECF3FF").attr("stroke", isDark ? "#00ffff" : "#465FFF").attr("stroke-width", 2.5).style("filter", isDark ? "url(#cyan-glow)" : "none");
        el.append("path").attr("d", "M-10,-12 h12 l8,8 v18 a2,2 0 0 1 -2,2 h-18 a2,2 0 0 1 -2,-2 v-24 a2,2 0 0 1 2,-2 z M2,-12 v8 h8").attr("fill", isDark ? "#fff" : "#465FFF").attr("transform", "scale(0.9)");
      }
      else if (d.type === "signal") {
        el.append("path").attr("d", "M0,-20 L18,-10 L18,10 L0,20 L-18,10 L-18,-10 Z").attr("fill", isDark ? "rgba(255,255,255,0.05)" : "#fff").attr("stroke", isDark ? "#fff" : "#465FFF").attr("stroke-width", 2);
        el.append("path").attr("d", ICONS[iconType]).attr("fill", "none").attr("stroke", isDark ? "#fff" : "#465FFF").attr("stroke-width", 1.5).attr("transform", "scale(0.8)");
      }
      else {
        el.append("circle").attr("r", 20).attr("fill", isDark ? "rgba(255,0,0,0.12)" : "rgba(255,0,0,0.08)").attr("stroke", "#ff0000").attr("stroke-width", 2.5).style("filter", isDark ? "url(#red-glow)" : "none");
        el.append("path").attr("d", ICONS[iconType]).attr("fill", "none").attr("stroke", "#ff0000").attr("stroke-width", 1.8).attr("transform", "scale(0.85)");
        el.append("circle").attr("r", 20).attr("fill", "none").attr("stroke", "#ff0000").attr("stroke-width", 1).append("animate").attr("attributeName", "r").attr("from", "20").attr("to", "45").attr("dur", "2.5s").attr("repeatCount", "indefinite");
      }
    });

    node.append("text").text(d => d.label).attr("x", d => d.level === 0 ? 35 : -30).attr("text-anchor", d => d.level === 0 ? "start" : "end").attr("alignment-baseline", "middle").attr("font-size", "10px").attr("font-weight", "800").attr("fill", isDark ? "#FFFFFF" : "#1A2231").attr("font-family", "Outfit").style("text-transform", "uppercase").style("letter-spacing", "0.1em").style("pointer-events", "none");

    // Dynamic Centering Logic
    const xExtent = d3.extent(positionedNodes, d => d.x) as [number, number];
    const yExtent = d3.extent(positionedNodes, d => d.y) as [number, number];
    const centerX = (xExtent[0] + xExtent[1]) / 2;
    const centerY = (yExtent[0] + yExtent[1]) / 2;
    const scale = 0.8;
    const tx = 500 - centerX * scale;
    const ty = 500 - centerY * scale;

    svg.transition().duration(750).call(zoom.transform, d3.zoomIdentity.translate(tx, ty).scale(scale));
  }, [graph, isDark, fileName]);

  return (
    <div className="w-full h-full min-h-[600px] relative bg-white dark:bg-[#020617] rounded-[2rem] overflow-hidden border border-gray-100 dark:border-slate-800/50 shadow-xl transition-colors duration-300">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute inset-0 opacity-[0.04] dark:opacity-[0.1]" style={{ backgroundImage: `linear-gradient(${isDark ? '#00ffff' : '#465FFF'} 1px, transparent 1px), linear-gradient(90deg, ${isDark ? '#00ffff' : '#465FFF'} 1px, transparent 1px)`, backgroundSize: "40px 40px" }}></div>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,transparent_0%,rgba(2,6,23,0.01)_100%)] dark:bg-[radial-gradient(circle_at_50%_50%,transparent_0%,#020617_85%)]"></div>
      </div>

      <svg ref={svgRef} width="100%" height="100%" viewBox={`0 0 1000 1000`} className="w-full h-full select-none relative z-10" />

      {/* Refined Mini Labels */}
      <div className="absolute top-5 left-6 flex flex-col gap-1 z-20 font-outfit pointer-events-none">
          <span className={`text-[8px] font-black uppercase tracking-[0.25em] ${isDark ? 'text-[#00ffff] opacity-80' : 'text-brand-500 opacity-60'}`}>Risk Detection active</span>
          <div className={`h-[1px] w-8 ${isDark ? 'bg-[#00ffff]/50' : 'bg-brand-500/30'}`}></div>
      </div>

      <div className="absolute top-5 right-6 flex items-center gap-2 px-3 py-1.5 bg-emerald-500/[0.03] dark:bg-emerald-500/[0.05] rounded-full border border-emerald-500/10 z-20 pointer-events-none">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
          <span className={`text-[8px] font-bold uppercase tracking-widest ${isDark ? 'text-emerald-400/80' : 'text-emerald-600/70'}`}>Privacy Shield</span>
      </div>
    </div>
  );
}
