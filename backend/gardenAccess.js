function gardenAccessFilter(userId) {
  return {
    OR: [
      { userId },
      { members: { some: { userId } } },
    ],
  };
}

function gardenAccessWhere(userId, id) {
  return { id, ...gardenAccessFilter(userId) };
}

function gardenOwnerWhere(userId, id) {
  return { id, userId };
}

function bedAccessWhere(userId, id) {
  return { id, garden: gardenAccessFilter(userId) };
}

function seasonAccessWhere(userId, id) {
  return { id, garden: gardenAccessFilter(userId) };
}

function plantingAccessWhere(userId, id) {
  return { id, season: { garden: gardenAccessFilter(userId) } };
}

function presentGarden(garden, userId) {
  const isOwner = garden.userId === userId;
  const membership = (garden.members || []).find((member) => member.userId === userId);
  const presented = { ...garden };
  delete presented.userId;
  delete presented.members;
  if (!isOwner) presented.shareToken = null;
  presented.access = {
    isOwner,
    role: isOwner ? 'owner' : (membership?.role || 'editor'),
  };
  presented.collaborators = (garden.members || []).map((member) => ({
    id: member.id,
    email: member.email,
    role: member.role,
    joinedAt: member.joinedAt,
    isCurrentUser: member.userId === userId,
  }));
  return presented;
}

module.exports = {
  bedAccessWhere,
  gardenAccessFilter,
  gardenAccessWhere,
  gardenOwnerWhere,
  plantingAccessWhere,
  presentGarden,
  seasonAccessWhere,
};
