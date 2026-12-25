import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { type Gear, gear, type NewGear } from "@/db/schema";

// Function to get a gear item by its slug
export async function getGearBySlug(slug: string): Promise<Gear | null> {
	const result = await db
		.select()
		.from(gear)
		.where(eq(gear.slug, slug))
		.limit(1);
	return result[0] || null;
}

// Function to insert a new gear item
export async function insertGear(newGearData: NewGear): Promise<Gear> {
	const result = await db.insert(gear).values(newGearData).returning();
	return result[0];
}

// Function to update an existing gear item (by ID)
export async function updateGear(
	id: string,
	updatedData: Partial<Omit<NewGear, "id" | "slug">>,
): Promise<Gear | null> {
	// Add updatedAt timestamp automatically
	const dataWithTimestamp = { ...updatedData, updatedAt: new Date() };
	const result = await db
		.update(gear)
		.set(dataWithTimestamp)
		.where(eq(gear.id, id))
		.returning();
	return result[0] || null;
}

// Upsert function: Inserts or updates gear based on slug
export async function upsertGear(gearData: NewGear): Promise<Gear> {
	if (!gearData.slug) {
		throw new Error("Slug is required for upsert operation.");
	}

	const existingGear = await getGearBySlug(gearData.slug);

	if (existingGear) {
		// Update existing gear
		console.log(`Updating existing gear: ${gearData.slug}`);
		const { id, slug, ...updateData } = gearData;
		const updated = await updateGear(existingGear.id, updateData);
		if (!updated) {
			throw new Error(`Failed to update gear with slug: ${gearData.slug}`);
		}
		return updated;
	}

	// Insert new gear
	console.log(`Inserting new gear: ${gearData.slug}`);
	const inserted = await insertGear(gearData);
	return inserted;
}
