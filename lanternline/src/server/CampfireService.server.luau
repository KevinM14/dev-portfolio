--!strict
-- Server-validated RemoteEvent handler for shared campfires.
--
-- Co-op survival loop: the team keeps campfires burning through the night.
-- A client asks to add fuel with:  AddFuel:FireServer(campfireModel, "Wood")
--
-- The client is never trusted. Every request is checked for:
--   1. argument types (exploiters can send anything)
--   2. a rate limit per player
--   3. the target being a real campfire in the world
--   4. the player being alive and close enough
--   5. the player actually owning the fuel (server-side inventory)
-- Only then does the server change state and tell everyone.

local CollectionService = game:GetService("CollectionService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Remotes = require(ReplicatedStorage.Shared.Remotes)

local CAMPFIRE_TAG = "Campfire"
local MAX_REACH = 12 -- studs
local COOLDOWN = 0.5 -- seconds between fuel actions per player
local MAX_FUEL = 300 -- seconds of burn time
local BURN_PER_SECOND = 1

-- Fuel types and how many seconds of burn time each adds.
local FUEL_VALUES: { [string]: number } = {
	Wood = 30,
	Coal = 90,
	Oil = 60,
}

local addFuelRemote = Remotes.event("AddFuel")
local fireUpdatedRemote = Remotes.event("CampfireUpdated")

-- Server-side state. In the full game, inventories come from the save system.
local inventories: { [Player]: { [string]: number } } = {}
local lastAction: { [Player]: number } = {}

local function getFuel(campfire: Model): number
	return (campfire:GetAttribute("Fuel") :: number?) or 0
end

local function setFuel(campfire: Model, amount: number)
	local clamped = math.clamp(amount, 0, MAX_FUEL)
	campfire:SetAttribute("Fuel", clamped)
	fireUpdatedRemote:FireAllClients(campfire, clamped)
end

local function isRateLimited(player: Player): boolean
	local now = os.clock()
	local last = lastAction[player]
	if last and now - last < COOLDOWN then
		return true
	end
	lastAction[player] = now
	return false
end

local function getRootPart(player: Player): BasePart?
	local character = player.Character
	if not character then
		return nil
	end
	local humanoid = character:FindFirstChildOfClass("Humanoid")
	if not humanoid or humanoid.Health <= 0 then
		return nil
	end
	local root = character:FindFirstChild("HumanoidRootPart")
	return if root and root:IsA("BasePart") then root else nil
end

local function onAddFuel(player: Player, campfire: unknown, fuelType: unknown)
	-- 1. Types
	if typeof(campfire) ~= "Instance" or not (campfire :: Instance):IsA("Model") then
		return
	end
	if typeof(fuelType) ~= "string" then
		return
	end
	local model = campfire :: Model
	local fuelName = fuelType :: string
	local fuelValue = FUEL_VALUES[fuelName]
	if not fuelValue then
		return
	end

	-- 2. Rate limit
	if isRateLimited(player) then
		return
	end

	-- 3. Must be a real campfire that is placed in the world
	if not CollectionService:HasTag(model, CAMPFIRE_TAG) or not model:IsDescendantOf(workspace) then
		return
	end

	-- 4. Alive and in reach (measured on the server, not trusted from the client)
	local root = getRootPart(player)
	if not root then
		return
	end
	if (root.Position - model:GetPivot().Position).Magnitude > MAX_REACH then
		return
	end

	-- 5. Owns the fuel
	local inventory = inventories[player]
	if not inventory then
		return
	end
	local count = inventory[fuelName] or 0
	if count <= 0 then
		return
	end
	if getFuel(model) >= MAX_FUEL then
		return -- full; don't take the item
	end

	inventory[fuelName] = count - 1
	setFuel(model, getFuel(model) + fuelValue)
end

addFuelRemote.OnServerEvent:Connect(onAddFuel)

Players.PlayerAdded:Connect(function(player: Player)
	-- Starter kit. The full game loads this from DataStores.
	inventories[player] = { Wood = 5, Coal = 1 }
end)

Players.PlayerRemoving:Connect(function(player: Player)
	-- Avoid leaking per-player tables.
	inventories[player] = nil
	lastAction[player] = nil
end)

-- Burn down every campfire once per second.
task.spawn(function()
	while true do
		task.wait(1)
		for _, instance in CollectionService:GetTagged(CAMPFIRE_TAG) do
			if instance:IsA("Model") and getFuel(instance) > 0 then
				setFuel(instance, getFuel(instance) - BURN_PER_SECOND)
			end
		end
	end
end)
