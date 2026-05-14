// Owner module for managing owners and premium users

class OwnerManager {
  constructor(database, saveCallback) {
    this.database = database;
    this.saveDatabase = saveCallback;
  }

  // Add new owner
  addOwner(userId, days) {
    if (!this.database.owners.includes(userId)) {
      this.database.owners.push(userId);
      this.database.ownerExpiry[userId] = Date.now() + (days * 24 * 60 * 60 * 1000);
      this.saveDatabase();
      return true;
    }
    return false;
  }

  // Remove owner
  removeOwner(userId) {
    if (this.database.owners.includes(userId)) {
      this.database.owners = this.database.owners.filter(id => id !== userId);
      delete this.database.ownerExpiry[userId];
      this.saveDatabase();
      return true;
    }
    return false;
  }

  // Add premium user
  addPremium(userId, days) {
    if (!this.database.premium.includes(userId)) {
      this.database.premium.push(userId);
      this.database.premiumExpiry[userId] = Date.now() + (days * 24 * 60 * 60 * 1000);
      this.saveDatabase();
      return true;
    }
    return false;
  }

  // Remove premium user
  removePremium(userId) {
    if (this.database.premium.includes(userId)) {
      this.database.premium = this.database.premium.filter(id => id !== userId);
      delete this.database.premiumExpiry[userId];
      this.saveDatabase();
      return true;
    }
    return false;
  }

  // Check if user is owner
  isOwner(userId) {
    if (this.database.owners.includes(userId)) {
      // Check expiry
      if (this.database.ownerExpiry[userId] && this.database.ownerExpiry[userId] < Date.now()) {
        this.removeOwner(userId);
        return false;
      }
      return true;
    }
    return false;
  }

  // Check if user is premium
  isPremium(userId) {
    if (this.database.premium.includes(userId)) {
      // Check expiry
      if (this.database.premiumExpiry[userId] && this.database.premiumExpiry[userId] < Date.now()) {
        this.removePremium(userId);
        return false;
      }
      return true;
    }
    return false;
  }

  // Get all owners
  getAllOwners() {
    return this.database.owners;
  }

  // Get all premium users
  getAllPremium() {
    return this.database.premium;
  }

  // Get total users
  getTotalUsers() {
    return this.database.users.length;
  }
}

module.exports = OwnerManager;