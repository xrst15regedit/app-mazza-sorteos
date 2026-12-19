import React, { useEffect, useMemo, useState } from 'react';

interface SlotMachineProps {
  names: string[];
  winner: string;
  onFinish?: () => void;
}

const ITEM_HEIGHT = 86;

export const SlotMachine: React.FC<SlotMachineProps> = ({ names, winner, onFinish }) => {
  const [spinning, setSpinning] = useState(false);

  const reelItems = useMemo(() => {
    const pool = names.length > 0 ? names : [winner];
    const items: string[] = [];
    for (let i = 0; i < 24; i++) {
      items.push(pool[i % pool.length]);
    }
    if (items[items.length - 1] === winner && pool.length > 1) {
      const alt = pool.find((n) => n !== winner) || winner;
      items.push(alt);
    }
    items.push(winner);
    return items;
  }, [names, winner]);

  useEffect(() => {
    const startTimer = window.setTimeout(() => {
      setSpinning(true);
    }, 50);

    const endTimer = window.setTimeout(() => {
      onFinish?.();
    }, 1500);

    return () => {
      window.clearTimeout(startTimer);
      window.clearTimeout(endTimer);
    };
  }, [onFinish]);

  const targetOffset = (reelItems.length - 1) * ITEM_HEIGHT;

  return (
    <div className="ms-slot-machine" role="status" aria-live="polite">
      <div
        className="ms-slot-reel"
        style={{
          transform: spinning ? `translateY(-${targetOffset}px)` : 'translateY(0px)',
          transition: spinning ? 'transform 1.4s cubic-bezier(0.12, 0.85, 0.18, 1)' : 'none',
        }}
      >
        {reelItems.map((name, idx) => (
          <div className="ms-slot-item" key={`${name}-${idx}`}>
            {name}
          </div>
        ))}
      </div>
    </div>
  );
};
