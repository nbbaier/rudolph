import { PartNotDefinedError } from "../errors";
import type { PartNumber } from "../lib/solution";
import { recordSubmission, submitAnswer } from "../utils/answer";
import {
	buildDayPaths,
	executeSolution,
	type Part,
} from "../utils/cli-helpers";
import type { GuessEntry } from "../utils/guesses";
import { loadGuesses } from "../utils/guesses";
import { refreshCommand } from "./refresh";

function normalizeAnswer(value: unknown): string {
	if (value === undefined || value === null) {
		return "";
	}
	return String(value).trim();
}

function findDuplicate(
	guesses: GuessEntry[],
	part: PartNumber,
	answer: string,
): GuessEntry | undefined {
	return guesses
		.slice()
		.reverse()
		.find((g) => g.part === part && g.answer === answer);
}

function getBounds(guesses: GuessEntry[], part: PartNumber) {
	const lows = guesses.filter((g) => g.part === part && g.status === "too_low");
	const highs = guesses.filter(
		(g) => g.part === part && g.status === "too_high",
	);
	const maxLow = Math.max(
		...lows.map((g) => Number(g.answer)).filter((n) => Number.isFinite(n)),
		-Infinity,
	);
	const minHigh = Math.min(
		...highs.map((g) => Number(g.answer)).filter((n) => Number.isFinite(n)),
		Infinity,
	);
	return { maxLow, minHigh };
}

async function handlePart(
	year: string,
	day: string,
	part: PartNumber,
	answer: string,
	guesses: GuessEntry[],
	outputDir?: string,
	refreshAfter?: boolean,
): Promise<GuessEntry> {
	if (!answer) {
		throw new Error(`No answer produced for part ${part}`);
	}
	const duplicate = findDuplicate(guesses, part, answer);
	if (duplicate && duplicate.status !== "wait") {
		console.log(
			`Skipping duplicate answer for part ${part}: ${answer} (${duplicate.status})`,
		);
		return duplicate;
	}
	const { maxLow, minHigh } = getBounds(guesses, part);
	const numericAnswer = Number(answer);
	if (Number.isFinite(numericAnswer)) {
		if (maxLow !== -Infinity && numericAnswer <= maxLow) {
			console.log(`Warning: previous too_low at ${maxLow}`);
		}
		if (minHigh !== Infinity && numericAnswer >= minHigh) {
			console.log(`Warning: previous too_high at ${minHigh}`);
		}
	}
	const submission = await submitAnswer(year, day, part, answer);
	const entry = await recordSubmission(
		{
			year,
			day,
			part,
			answer,
			status: submission.status,
			message: submission.message,
		},
		outputDir,
	);
	console.log(`Part ${part}: ${submission.message}`);
	if (submission.status === "wait") {
		console.log("AoC asked to wait before retrying.");
	}
	if (submission.status === "correct" && part === "1" && refreshAfter) {
		await refreshCommand(year, day, false, outputDir);
	}
	return entry;
}

export async function answerCommand(
	year: string,
	day: string,
	part: Part = "1",
	outputDir?: string,
	refreshAfter = true,
): Promise<void> {
	const paths = buildDayPaths(year, day, outputDir);
	const guesses = await loadGuesses(year, day, outputDir);
	const parts: PartNumber[] = part === "both" ? ["1", "2"] : [part];
	const result = await executeSolution(paths.solution, paths.input, part);
	// Submit nothing unless the Solution defines every requested part.
	// (executeSolution already rejects a single undefined part; with "both" it
	// skips undefined parts instead.)
	for (const p of parts) {
		if (result[`p${p}`] === undefined) {
			throw new PartNotDefinedError(paths.solution, p);
		}
	}
	for (const p of parts) {
		const answer = normalizeAnswer(result[`p${p}`]);
		const entry = await handlePart(
			year,
			day,
			p,
			answer,
			guesses,
			outputDir,
			refreshAfter,
		);
		guesses.push(entry);
	}
}
