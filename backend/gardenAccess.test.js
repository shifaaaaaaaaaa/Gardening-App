const {
  bedAccessWhere,
  gardenAccessFilter,
  gardenAccessWhere,
  gardenOwnerWhere,
  plantingAccessWhere,
  presentGarden,
  seasonAccessWhere,
} = require('./gardenAccess');

describe('garden collaboration access filters', () => {
  it('allows either the owner or an explicit member', () => {
    expect(gardenAccessFilter('user-2')).toEqual({
      OR: [
        { userId: 'user-2' },
        { members: { some: { userId: 'user-2' } } },
      ],
    });
  });

  it('carries the same access boundary through garden children', () => {
    const access = gardenAccessFilter('user-2');
    expect(gardenAccessWhere('user-2', 'garden-1')).toEqual({ id: 'garden-1', ...access });
    expect(bedAccessWhere('user-2', 'bed-1')).toEqual({ id: 'bed-1', garden: access });
    expect(seasonAccessWhere('user-2', 'season-1')).toEqual({ id: 'season-1', garden: access });
    expect(plantingAccessWhere('user-2', 'planting-1')).toEqual({
      id: 'planting-1',
      season: { garden: access },
    });
  });

  it('keeps owner-only operations owner-only', () => {
    expect(gardenOwnerWhere('owner-1', 'garden-1')).toEqual({
      id: 'garden-1',
      userId: 'owner-1',
    });
  });
});

describe('garden collaboration presentation', () => {
  const garden = {
    id: 'garden-1',
    name: 'Back yard',
    userId: 'owner-1',
    shareToken: 'public-secret',
    members: [
      {
        id: 'member-1',
        userId: 'user-2',
        email: 'helper@example.com',
        role: 'editor',
        joinedAt: new Date('2026-07-31T00:00:00Z'),
      },
    ],
  };

  it('marks an owner and keeps owner controls available', () => {
    const result = presentGarden(garden, 'owner-1');
    expect(result.access).toEqual({ isOwner: true, role: 'owner' });
    expect(result.shareToken).toBe('public-secret');
    expect(result.userId).toBeUndefined();
  });

  it('marks a collaborator without exposing the public share token', () => {
    const result = presentGarden(garden, 'user-2');
    expect(result.access).toEqual({ isOwner: false, role: 'editor' });
    expect(result.shareToken).toBeNull();
    expect(result.collaborators[0]).toMatchObject({
      email: 'helper@example.com',
      isCurrentUser: true,
    });
  });
});
