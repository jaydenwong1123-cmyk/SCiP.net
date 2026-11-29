-- Each Crimson Hand division can announce its approved promotions in its own channel.
ALTER TABLE "CouncilDivisionConfig" ADD COLUMN "announceChannelId" TEXT NOT NULL DEFAULT '';
