import React, { useEffect, useRef } from 'react';
import { useEchoStore } from '../stores/echoStore';

export const EchoOrb = () => {
  const canvasRef = useRef(null);
  const status = useEchoStore((state) => state.status);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    let animationFrameId;
    let angle = 0;
    let particles = [];
    const numParticles = 45;

    for (let i = 0; i < numParticles; i++) {
      particles.push({
        x: (Math.random() - 0.5) * 160,
        y: (Math.random() - 0.5) * 160,
        radius: Math.random() * 2 + 1,
        speed: Math.random() * 0.02 + 0.005,
        angle: Math.random() * Math.PI * 2
      });
    }

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2;
      angle += 0.015;

      // Color palettes per status state
      let coreColor = 'rgba(56, 189, 248, ';
      let ringColor = '#0ea5e9';
      let outerColor = 'rgba(12, 74, 110, ';
      let speedMult = 1.0;

      if (status === 'LISTENING') {
        coreColor = 'rgba(74, 222, 128, ';
        ringColor = '#22c55e';
        outerColor = 'rgba(20, 83, 45, ';
        speedMult = 1.4;
      } else if (status === 'THINKING') {
        coreColor = 'rgba(168, 85, 247, ';
        ringColor = '#a855f7';
        outerColor = 'rgba(88, 28, 135, ';
        speedMult = 2.2;
      } else if (status === 'EXECUTING') {
        coreColor = 'rgba(251, 146, 60, ';
        ringColor = '#f97316';
        outerColor = 'rgba(124, 45, 18, ';
        speedMult = 2.8;
      } else if (status === 'SPEAKING') {
        coreColor = 'rgba(224, 242, 254, ';
        ringColor = '#38bdf8';
        outerColor = 'rgba(14, 165, 233, ';
        speedMult = 1.8;
      }

      // 1. Draw outer ambient glowing halo
      const outerGlow = ctx.createRadialGradient(centerX, centerY, 30, centerX, centerY, 130);
      outerGlow.addColorStop(0, coreColor + '0.35)');
      outerGlow.addColorStop(0.6, outerColor + '0.15)');
      outerGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = outerGlow;
      ctx.beginPath();
      ctx.arc(centerX, centerY, 140, 0, Math.PI * 2);
      ctx.fill();

      // 2. Draw rotating Sci-Fi HUD Concentric Rings
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(angle * speedMult);

      ctx.strokeStyle = ringColor;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([12, 8, 4, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, 85, 0, Math.PI * 2);
      ctx.stroke();

      ctx.rotate(-angle * speedMult * 1.8);
      ctx.lineWidth = 1;
      ctx.setLineDash([40, 20]);
      ctx.beginPath();
      ctx.arc(0, 0, 70, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();

      // 3. Draw central pulsating core
      const pulseSize = Math.sin(angle * 3 * speedMult) * 6;
      const coreGradient = ctx.createRadialGradient(
        centerX, centerY, 5,
        centerX, centerY, 50 + pulseSize
      );
      coreGradient.addColorStop(0, '#ffffff');
      coreGradient.addColorStop(0.4, coreColor + '0.95)');
      coreGradient.addColorStop(1, coreColor + '0.0)');

      ctx.fillStyle = coreGradient;
      ctx.beginPath();
      ctx.arc(centerX, centerY, 52 + pulseSize, 0, Math.PI * 2);
      ctx.fill();

      // 4. Draw orbiting particle cloud
      ctx.save();
      ctx.translate(centerX, centerY);
      particles.forEach((p) => {
        p.angle += p.speed * speedMult;
        const currentR = 55 + Math.sin(p.angle * 2) * 20;
        const px = Math.cos(p.angle) * currentR;
        const py = Math.sin(p.angle) * currentR;

        ctx.fillStyle = coreColor + '0.85)';
        ctx.beginPath();
        ctx.arc(px, py, p.radius, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [status]);

  const handleOrbClick = () => {
    if (status === 'SPEAKING') {
      import('../services/websocket').then(({ wsService }) => {
        wsService.stopSpeaking();
      });
    }
  };

  return (
    <div className="relative flex flex-col items-center justify-center my-4">
      <div
        onClick={handleOrbClick}
        className={`relative flex items-center justify-center transition-all ${
          status === 'SPEAKING' ? 'cursor-pointer hover:scale-105 active:scale-95' : ''
        }`}
        title={status === 'SPEAKING' ? "Click or say 'Stop' / press Space to interrupt" : "ECHO Core"}
      >
        <canvas
          ref={canvasRef}
          width={320}
          height={320}
          className="rounded-full glow-cyan"
        />
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <div className="text-xs font-mono tracking-widest text-cyan-400 font-bold uppercase drop-shadow">
            {status === 'SPEAKING' ? 'SPEAKING' : 'ECHO CORE'}
          </div>
          <div className="text-[10px] font-mono text-cyan-300/70 tracking-wider mt-1">
            {status === 'SPEAKING' ? (
              <span className="text-rose-400 font-bold animate-pulse">SAY "STOP" OR CLICK</span>
            ) : (
              'V1.0 • ONLINE'
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

