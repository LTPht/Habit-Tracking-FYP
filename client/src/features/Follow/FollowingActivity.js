import React, { useEffect, useState } from "react";

function FollowingActivity({ backendURL }) {
  const [followingActivity, setFollowingActivity] = useState([]);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    fetch(`${backendURL}/api/users/following-activity`, {
      credentials: "include",
    })
      .then((res) => res.json())
      .then((data) => {
        setFollowingActivity(data);
        setIndex(0);
      })
      .catch(() => {
        setFollowingActivity([]);
      });
  }, [backendURL]);

  const current = followingActivity[index];

  return (
    <div>
      <h2>Daily Habit Progress from People You Follow</h2>

      {followingActivity.length === 0 ? (
        <p>No updates yet. Follow someone to start seeing activity here!</p>
      ) : (
        <>
          <div>
            <button disabled={index === 0} onClick={() => setIndex(index - 1)}>‹</button>
            <span>{index + 1} of {followingActivity.length}</span>
            <button disabled={index === followingActivity.length - 1} onClick={() => setIndex(index + 1)}>›</button>
          </div>
          {current && current.friend && (
            <div>
              <h3>{current.friend.username}'s Daily Progress</h3>
              <p><strong>✅Completed Habits Today:</strong></p>
              {current.habits.filter(h => h.completedToday).length > 0 ? (
                current.habits
                  .filter(h => h.completedToday)
                  .sort((a, b) => b.streak - a.streak)
                  .map(habit => (
                    <p key={habit.id}>{habit.name} — {habit.streak}-day streak</p>
                  ))
              ) : (
                <p>None completed today.</p>
              )}
              <p><strong>🕒 Pending Habits:</strong> {
                current.habits.filter(h => !h.completedToday).length
              }</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default FollowingActivity;