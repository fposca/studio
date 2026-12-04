import React from "react";
import "./score-rewards.css";

export default function ScoreRewards({ rewards = [], paused, onFinish, className = "" }) {
  return <div className={`nk-score-rewards${paused ? " is-paused" : ""} ${className}`} aria-live="polite" aria-relevant="additions" aria-atomic="false">
    {rewards.map(reward => <div className="nk-score-reward" key={reward.id}
      style={{ "--reward-slot": reward.slot }} data-reward-id={reward.id} data-reward-kind={reward.kind || "score"}>
      <div className="nk-score-reward-pop" onAnimationEnd={event => {
        if (event.target === event.currentTarget) onFinish(reward.id);
      }}>
        <div className="nk-score-reward-burst" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>
        <div className="nk-score-reward-plate">
          <span className="nk-score-reward-caption">{reward.caption || "PUNTOS"}</span>
          <strong className="nk-score-reward-number">+{reward.amount}</strong>
          <span className="nk-score-reward-label">{reward.label}</span>
        </div>
      </div>
    </div>)}
  </div>;
}
