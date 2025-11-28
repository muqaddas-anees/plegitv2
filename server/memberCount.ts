import { storage } from "./storage";
import { db } from "./db";
import { users } from "@shared/schema";
import { eq, and } from "drizzle-orm";

export class MemberCountService {
  async getActiveMemberCount(orgId: string): Promise<number> {
    const result = await db
      .select()
      .from(users)
      .where(eq(users.orgId, orgId));

    return result.length;
  }

  async updateOrganizationMemberCount(orgId: string): Promise<number> {
    const memberCount = await this.getActiveMemberCount(orgId);
    
    const subscription = await storage.getOrganizationSubscription(orgId);
    if (subscription) {
      await storage.updateOrganizationSubscription(subscription.id, {
        memberCount,
      });
    }

    return memberCount;
  }

  async checkAndQueueAutoUpgrade(orgId: string): Promise<boolean> {
    const currentMemberCount = await this.updateOrganizationMemberCount(orgId);
    
    const subscription = await storage.getOrganizationSubscription(orgId);
    if (!subscription) {
      return false;
    }

    const currentPlan = await storage.getSubscriptionPlan(subscription.planId);
    if (!currentPlan) {
      return false;
    }

    if (currentPlan.maxMembers && currentMemberCount > currentPlan.maxMembers) {
      const allPlans = await storage.listSubscriptionPlans(true);
      const nextPlan = allPlans.find(
        (p) => p.minMembers <= currentMemberCount && (!p.maxMembers || currentMemberCount <= p.maxMembers)
      );

      if (nextPlan && nextPlan.id !== currentPlan.id) {
        await storage.updateOrganizationSubscription(subscription.id, {
          autoUpgradeQueued: true,
        });

        console.log(
          `Auto-upgrade queued for org ${orgId}: ${currentPlan.name} -> ${nextPlan.name} (${currentMemberCount} members)`
        );

        return true;
      }
    }

    return false;
  }

  async getRecommendedTier(memberCount: number): Promise<any> {
    const plans = await storage.listSubscriptionPlans(true);
    
    const recommended = plans.find(
      (p) => p.minMembers <= memberCount && (!p.maxMembers || memberCount <= p.maxMembers)
    );

    return recommended || plans[plans.length - 1]; // Default to enterprise if exceeds all tiers
  }

  async getTierUsagePercentage(orgId: string): Promise<number> {
    const subscription = await storage.getOrganizationSubscription(orgId);
    if (!subscription) {
      return 0;
    }

    const currentPlan = await storage.getSubscriptionPlan(subscription.planId);
    if (!currentPlan || !currentPlan.maxMembers) {
      return 0; // Enterprise tier has no limit
    }

    const memberCount = subscription.memberCount;
    const percentage = (memberCount / currentPlan.maxMembers) * 100;

    return Math.min(percentage, 100);
  }
}

export const memberCountService = new MemberCountService();
