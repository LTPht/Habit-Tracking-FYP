function hasKickExpired(kickedAt) {
  if (!kickedAt) return true;
  const now = new Date();
  return now - new Date(kickedAt) >= 1000 * 60 * 60 * 24;
}

const autoUnbanExpiredKicks = async (group) => {
  const updates = [];

  group.blacklist.forEach((userId) => {
    const kickedAt = group.kickTimestamps?.get(userId.toString());
    if (hasKickExpired(kickedAt)) {
      group.blacklist.pull(userId);
      group.kickTimestamps.delete(userId.toString());
      updates.push(userId);
    }
  });

  if (updates.length) await group.save();
  return updates;
};

module.exports = { hasKickExpired, autoUnbanExpiredKicks };