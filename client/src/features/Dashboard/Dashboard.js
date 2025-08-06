import React, { useEffect, useState } from "react";

function Dashboard({ user, backendURL }) {
    const [habits, setHabits] = useState([]);
    const [loading, setLoading] = useState(true);
    const [newHabit, setNewHabit] = useState("");
    const [completingId, setCompletingId] = useState(null);

    // Fetch habits on mount
    useEffect(() => {
        fetch(`${backendURL}/api/habits/habits`, {
            method: "GET",
            credentials: "include",
        })
            .then((res) => {
                if (!res.ok) throw new Error("Failed to fetch habits");
                return res.json();
            })
            .then((data) => setHabits(data.habits || []))
            .catch((err) => console.error("Error fetching habits:", err))
            .finally(() => setLoading(false));
    }, [backendURL]);


    function getNormalizedToday() {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return today;
    }
    const normalizeToLocalDate = (date) => {
        const d = new Date(date);
        d.setHours(0, 0, 0, 0);
        return d;
    };

    // Handle form submission
    const handleSubmit = (e) => {
        e.preventDefault();
        if (!newHabit.trim()) return;

        fetch(`${backendURL}/api/habits`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ name: newHabit }),
        })
            .then((res) => {
                if (!res.ok) throw new Error("Failed to add habit");
                return res.json();
            })
            .then((createdHabit) => {
                setHabits((prev) => [...prev, createdHabit]);
                setNewHabit("");
            })
            .catch((err) => console.error("Error adding habit:", err));
    };

    const isCompletedToday = (habit) => {
        const today = getNormalizedToday();
        return (habit.completedDates || []).some((date) => {
            return normalizeToLocalDate(date).getTime() === today.getTime();
        });
    };

    function calculateStreak(dates = []) {
        const today = normalizeToLocalDate(new Date());
        const dateSet = new Set(dates.map(d => normalizeToLocalDate(d).getTime()));
        const sorted = [...dateSet].sort((a, b) => b - a);

        let streak = 0;
        for (let i = 0; i < sorted.length; i++) {
            const expected = today.getTime() - 1000 * 60 * 60 * 24 * streak;
            if (sorted[i] === expected) {
                streak++;
            } else {
                break;
            }
        }

        return streak;
    }


    return (
        <div className="App">
            <div>
                <h1>Welcome, {user.username}!</h1>
            </div>
            <h3>Your Habits</h3>
            <form onSubmit={handleSubmit}>
                <input
                    type="text"
                    value={newHabit}
                    onChange={(e) => setNewHabit(e.target.value)}
                    placeholder="Add a new habit..."
                />
                <button type="submit">Add Habit</button>
            </form>
            {loading ? (
                <p>Loading habits...</p>
            ) : habits.length > 0 ? (

                <ul>
                    {habits.map(habit => {
                        const doneToday = isCompletedToday(habit);
                        const streak = calculateStreak(habit.completedDates || []);
                        return (
                            <div key={habit._id}>
                                <span>{habit.name} — Streak: {streak} day{streak !== 1 ? "s" : ""}</span>
                                <button
                                    onClick={() => {
                                        setCompletingId(habit._id);
                                        fetch(`${backendURL}/api/habits/${habit._id}/complete`, {
                                            method: "PATCH",
                                            credentials: "include",
                                        })
                                            .then(res => res.json())
                                            .then(updatedHabit => {
                                                setHabits(prev =>
                                                    prev.map(h =>
                                                        h._id === updatedHabit._id ? updatedHabit : h
                                                    )
                                                );
                                            })
                                            .finally(() => setCompletingId(null));
                                    }}
                                    disabled={doneToday || completingId === habit._id}
                                >
                                    {doneToday ? "✅ Completed" : completingId === habit._id ? "Saving..." : "Mark as Done"}
                                </button>
                                <button
                                    onClick={() => {
                                        fetch(`${backendURL}/api/habits/${habit._id}`, {
                                            method: "DELETE",
                                            credentials: "include",
                                        })
                                            .then((res) => res.json())
                                            .then(() =>
                                                setHabits((prev) => prev.filter((h) => h._id !== habit._id))
                                            );
                                    }}
                                    style={{ marginLeft: "8px", backgroundColor: "crimson", color: "white" }}
                                >
                                    🗑 Delete
                                </button>
                            </div>
                        );
                    })}
                </ul>
            ) : (
                <p>No habits yet—get started!</p>
            )}
        </div >
    );
}

export default Dashboard;