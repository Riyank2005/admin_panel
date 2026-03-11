/**
 * Elo Rating System Implementation
 */

export const calculateElo = (ratingA, ratingB, scoreA, kFactor = 32) => {
    // ratingA: Player A's current rating
    // ratingB: Player B's current rating
    // scoreA: Actual score for Player A (1 for win, 0 for loss, 0.5 for draw)
    // kFactor: The maximum change in rating

    // Expected score for Player A
    const expectedA = 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));

    // New rating for Player A
    const newRatingA = Math.round(ratingA + kFactor * (scoreA - expectedA));

    return newRatingA;
};

export const getEloChange = (ratingA, ratingB, scoreA, kFactor = 32) => {
    const newRating = calculateElo(ratingA, ratingB, scoreA, kFactor);
    return newRating - ratingA;
};
