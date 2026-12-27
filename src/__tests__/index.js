import { describe, it, expect } from "vitest";
import path from "node:path";
import Ajv from "ajv";
import Ajv8 from "ajv8";
import { getSchemaAndData } from "../test-helpers";
import betterAjvErrors from "../";

const fixturePath = path.join(__dirname, "..", "__fixtures__");
const colors = {
	error: (text) => `<red>${text}</color>`,
	property: (text) => `<magenta>${text}</color>`,
	bold: (text) => `<bold>${text}</intensity>`,
};

function ajv8(options) {
	return new Ajv8(options);
}

function latest(options) {
	return new Ajv(options);
}

describe.each([
	["AJV v8", ajv8],
	["AJV latest", latest],
])("%s", (_, getAjvInstance) => {
	it("should output error with reconstructed codeframe", async () => {
		const [schema, data] = await getSchemaAndData("default", fixturePath);
		const ajv = getAjvInstance();
		const validate = ajv.compile(schema);
		const valid = validate(data);
		expect(valid).toBeFalsy();

		const res = betterAjvErrors(schema, data, validate.errors, {
			format: "cli",
			indent: 2,
			colors: colors,
		});
		expect(res).toMatchSnapshot();
	});

	it("should output error with codeframe", async () => {
		const [schema, data, json] = await getSchemaAndData("default", fixturePath);
		const ajv = getAjvInstance();
		const validate = ajv.compile(schema);
		const valid = validate(data);
		expect(valid).toBeFalsy();

		const res = betterAjvErrors(schema, data, validate.errors, {
			format: "cli",
			json,
			colors: colors,
		});
		expect(res).toMatchSnapshot();
	});

	it("should report an enum error alongside a type error on another property", () => {
		const schema = {
			type: "object",
			properties: {
				mystring: { type: "string" },
				_responseFormat: { enum: [".json", ".csv"] },
			},
		};
		const data = { mystring: 42, _responseFormat: ".jsn" };
		const validate = getAjvInstance({ allErrors: true }).compile(schema);
		expect(validate(data)).toBe(false);

		const errors = betterAjvErrors(schema, data, validate.errors, { format: "js" });
		expect(errors).toMatchObject([
			{ path: "/mystring", error: expect.stringContaining("must be string") },
			{ path: "/_responseFormat", error: expect.stringContaining(".json, .csv") },
		]);
	});

	it("should output proper error for enumeration", async () => {
		const [schema, data] = await getSchemaAndData("enum", fixturePath);
		const ajv = getAjvInstance();
		const validate = ajv.compile(schema);
		const valid = validate(data);
		expect(valid).toBeFalsy();

		const res = betterAjvErrors(schema, data, validate.errors, {
			format: "cli",
			indent: 2,
			colors: colors,
		});
		expect(res).toMatchSnapshot();
	});
	it("should output proper error for enumeration in anyOf", async () => {
		const [schema, data] = await getSchemaAndData("enum-anyof", fixturePath);
		const ajv = getAjvInstance();
		const validate = ajv.compile(schema);
		const valid = validate(data);
		expect(valid).toBeFalsy();

		const res = betterAjvErrors(schema, data, validate.errors, {
			format: "cli",
			indent: 2,
			colors: colors,
		});
		expect(res).toMatchSnapshot();
	});
});
