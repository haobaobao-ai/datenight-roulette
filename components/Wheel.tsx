
import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { Restaurant } from '../types';

interface WheelProps {
  restaurants: Restaurant[];
  onResult: (restaurant: Restaurant) => void;
  isSpinning: boolean;
  targetRotation?: number;
}

const Wheel: React.FC<WheelProps> = ({ restaurants, onResult, isSpinning, targetRotation }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [rotation, setRotation] = useState(0);

  useEffect(() => {
    if (!svgRef.current || restaurants.length === 0) return;

    const width = 400;
    const height = 400;
    const radius = Math.min(width, height) / 2;
    const color = d3.scaleOrdinal(d3.schemePastel1);

    const svg = d3.select(svgRef.current)
      .attr('viewBox', `0 0 ${width} ${height}`)
      .html(''); // Clear previous

    const container = svg.append('g')
      .attr('transform', `translate(${width / 2}, ${height / 2})`);

    const pie = d3.pie<Restaurant>().value(d => d.weight).sort(null);
    const arc = d3.arc<any>().innerRadius(0).outerRadius(radius);

    const slices = container.selectAll('g.slice')
      .data(pie(restaurants))
      .enter()
      .append('g')
      .attr('class', 'slice');

    slices.append('path')
      .attr('d', arc)
      .attr('fill', (d, i) => color(i.toString()))
      .attr('stroke', '#fff')
      .attr('stroke-width', '2px');

    slices.append('text')
      .attr('transform', (d: any) => {
        const _d = arc.centroid(d);
        const [x, y] = _d;
        const rotate = (d.startAngle + d.endAngle) / 2 * 180 / Math.PI - 90;
        return `translate(${x * 1.5},${y * 1.5}) rotate(${rotate})`;
      })
      .attr('text-anchor', 'middle')
      .attr('font-size', '14px')
      .attr('font-weight', '600')
      .attr('fill', '#4a5568')
      .text(d => d.data.name);

  }, [restaurants]);

  useEffect(() => {
    if (targetRotation !== undefined) {
      setRotation(targetRotation);
    }
  }, [targetRotation]);

  return (
    <div className="relative flex flex-col items-center">
      {/* Indicator */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 z-10 -mt-4">
        <div className="w-8 h-8 bg-rose-500 rounded-full shadow-lg border-4 border-white flex items-center justify-center">
           <i className="fas fa-caret-down text-white"></i>
        </div>
      </div>
      
      <div 
        className="transition-transform duration-[5000ms] ease-out rounded-full shadow-2xl overflow-hidden border-8 border-white"
        style={{ transform: `rotate(${rotation}deg)` }}
      >
        <svg ref={svgRef} className="w-64 h-64 md:w-96 md:h-96" />
      </div>
    </div>
  );
};

export default Wheel;
