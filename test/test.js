// test.js
const assert = require("assert");
const { ObjectId } = require("mongodb");
const MongoWraper = require("../index")(
  process.env.MONGO_TEST_URI ||
    "mongodb://127.0.0.1:27017/?directConnection=true&serverSelectionTimeoutMS=2000&appName=mongosh+2.3.0",
);

const testCollection = "testCollection";
const testCollection2 = "testCollection2";
const testDB = "testDB";
const testIdDocument1 = "624e09075bda143a913c5d61";
const testIdDocument2 = "624e09075bda143a913c5d62";
const testIdDocument3 = "624e09075bda143a913c5d63";

const arrayToSave = [
  {
    _id: new ObjectId(testIdDocument1),
    name: "Test Document 1",
    status: "active",
    datetime: new Date(),
  },
  {
    _id: new ObjectId(testIdDocument2),
    name: "Test Document 2",
    status: "active",
    datetime: new Date(),
  },
  {
    _id: new ObjectId(testIdDocument3),
    name: "Test Document 3",
    status: "active",
    datetime: new Date(),
  },
];

const testIdDocument4 = "624e09075bda143a913c5d64";
const testIdDocument5 = "624e09075bda143a913c5d65";
const testIdDocument6 = "624e09075bda143a913c5d66";

const arrayToSaveReference = [
  {
    _id: new ObjectId(testIdDocument4),
    name: "Test Document 4",
    testCollection_id: new ObjectId(testIdDocument1),
    status: "active",
    datetime: new Date(),
  },
  {
    _id: new ObjectId(testIdDocument5),
    name: "Test Document 5",
    testCollection_id: new ObjectId(testIdDocument2),
    status: "active",
    datetime: new Date(),
  },
  {
    _id: new ObjectId(testIdDocument6),
    name: "Test Document 6",
    testCollection_id: new ObjectId(testIdDocument6),
    status: "active",
    datetime: new Date(),
  },
];

let passed = 0;
let failed = 0;

async function runTest(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (error) {
    failed++;
    console.error(`  ✗ ${name} — ${error.message}`);
  }
}

// --------------- Existing tests with assertions ---------------

const testSavetoMongo = async () => {
  const documentToSave = {
    _id: new ObjectId(testIdDocument1),
    name: "Test Document",
    status: "active",
    datetime: new Date(),
  };

  const result = await MongoWraper.SavetoMongo(
    documentToSave,
    testCollection,
    testDB,
  );

  assert.strictEqual(result.acknowledged, true, "insert should be acknowledged");
  assert.ok(result.insertedId, "insertedId should exist");
};

const testFindIDOne = async () => {
  const result = await MongoWraper.FindIDOne(
    testIdDocument1,
    testCollection,
    testDB,
  );

  assert.ok(result._id, "document should have _id");
  assert.strictEqual(result.name, "Test Document", "name should match");
};

const testUpdateMongoBy_id = async () => {
  const result = await MongoWraper.UpdateMongoBy_id(
    testIdDocument1,
    { newProperty: "newValue" },
    testCollection,
    testDB,
  );

  assert.strictEqual(result.matchedCount, 1, "should match 1 document");
  assert.strictEqual(result.modifiedCount, 1, "should modify 1 document");
};

const testDeleteMongoby_id = async () => {
  const result = await MongoWraper.DeleteMongoby_id(
    testIdDocument1,
    testCollection,
    testDB,
  );

  assert.strictEqual(result.deletedCount, 1, "should delete 1 document");
};

const testSavetoMongoMany = async () => {
  const result = await MongoWraper.SavetoMongoMany(
    arrayToSave,
    testCollection,
    testDB,
  );

  assert.strictEqual(result.acknowledged, true, "insert should be acknowledged");
  assert.strictEqual(result.insertedCount, 3, "should insert 3 documents");
};

const testAggregationMongo = async () => {
  const aggregationPipeline = [
    {
      $match: {
        _id: {
          $in: [
            new ObjectId(testIdDocument1),
            new ObjectId(testIdDocument2),
            new ObjectId(testIdDocument3),
          ],
        },
        status: { $ne: "deleted" },
      },
    },
    { $sort: { _id: -1 } },
  ];

  const result = await MongoWraper.AggregationMongo(
    aggregationPipeline,
    testCollection,
    testDB,
  );

  assert.strictEqual(result.length, 3, "should return 3 documents");
  assert.strictEqual(
    result[0]._id.toString(),
    testIdDocument3,
    "first result should be the last inserted (desc sort)",
  );
};

const testDeleteMongo = async (arrayToRemove, collection, expectedCount) => {
  const query = { _id: { $in: arrayToRemove } };
  const result = await MongoWraper.DeleteMongo(query, collection, testDB);

  assert.strictEqual(result.acknowledged, true, "delete should be acknowledged");
  assert.strictEqual(
    result.deletedCount,
    expectedCount,
    `should delete ${expectedCount} documents`,
  );
};

const testSaveManyBatch = async () => {
  const result = await MongoWraper.SaveManyBatch(
    arrayToSaveReference,
    testCollection2,
    testDB,
  );

  assert.strictEqual(result.acknowledged, true, "insert should be acknowledged");
  assert.strictEqual(result.insertedCount, 3, "should insert 3 documents");
};

const testUpdateMongoMany = async (collection) => {
  const result = await MongoWraper.UpdateMongoMany(
    { status: "active" },
    { newProperty: "newValue" },
    collection,
    testDB,
  );

  assert.strictEqual(result.matchedCount, 3, "should match 3 documents");
  assert.strictEqual(result.modifiedCount, 3, "should modify 3 documents");
};

const testND_PopulateAuto = async () => {
  const result = await MongoWraper.ND_PopulateAuto(
    { _id: testIdDocument4 },
    testCollection2,
    testDB,
  );

  assert.ok(Array.isArray(result), "result should be an array");
  assert.ok(result.length >= 1, "should return at least 1 document");
  assert.ok(
    Array.isArray(result[0].testCollection),
    "testCollection should be populated as array",
  );
  assert.strictEqual(
    result[0].testCollection[0]._id.toString(),
    testIdDocument1,
    "populated doc should match referenced _id",
  );
};

// --------------- Core CRUD tests ---------------

const testFindOne = async () => {
  const result = await MongoWraper.FindOne(
    { name: "Test Document 1" },
    testCollection,
    testDB,
  );

  assert.ok(result, "should return a document");
  assert.ok(result._id, "document should have _id");
  assert.strictEqual(result.name, "Test Document 1", "name should match");
};

const testFindMany = async () => {
  const result = await MongoWraper.FindMany(
    {
      _id: {
        $in: [
          new ObjectId(testIdDocument1),
          new ObjectId(testIdDocument2),
          new ObjectId(testIdDocument3),
        ],
      },
      status: "active",
    },
    testCollection,
    testDB,
  );

  assert.ok(Array.isArray(result), "should return an array");
  assert.strictEqual(result.length, 3, "should find 3 active documents");
};

const testFindManyLimit = async () => {
  const result = await MongoWraper.FindManyLimit(
    {
      _id: {
        $in: [
          new ObjectId(testIdDocument1),
          new ObjectId(testIdDocument2),
          new ObjectId(testIdDocument3),
        ],
      },
    },
    2,
    testCollection,
    testDB,
  );

  assert.ok(Array.isArray(result), "should return an array");
  assert.strictEqual(result.length, 2, "should return only 2 documents");
};

const testUpdateMongo = async () => {
  const result = await MongoWraper.UpdateMongo(
    { name: "Test Document 1" },
    { updatedField: "updated" },
    testCollection,
    testDB,
  );

  assert.strictEqual(result.matchedCount, 1, "should match 1 document");
  assert.strictEqual(result.modifiedCount, 1, "should modify 1 document");
};

const testUpsertMongo = async () => {
  const upsertId = "624e09075bda143a913c5d70";

  const insertResult = await MongoWraper.UpsertMongo(
    { _id: new ObjectId(upsertId) },
    { name: "Upserted Doc", status: "active" },
    testCollection,
    testDB,
  );

  assert.ok(insertResult.upsertedId, "should insert new document");

  const updateResult = await MongoWraper.UpsertMongo(
    { _id: new ObjectId(upsertId) },
    { name: "Upserted Doc", status: "updated" },
    testCollection,
    testDB,
  );

  assert.strictEqual(updateResult.matchedCount, 1, "should match existing document");
  assert.strictEqual(updateResult.upsertedCount, 0, "should not insert again");

  await MongoWraper.DeleteMongoby_id(upsertId, testCollection, testDB);
};

const testCount = async () => {
  const result = await MongoWraper.Count(
    {
      _id: {
        $in: [
          new ObjectId(testIdDocument1),
          new ObjectId(testIdDocument2),
          new ObjectId(testIdDocument3),
        ],
      },
    },
    testCollection,
    testDB,
  );

  assert.strictEqual(typeof result, "number", "should return a number");
  assert.strictEqual(result, 3, "should count 3 documents");
};

// --------------- ConvertIdtoObjectId tests ---------------

const { ConvertIdtoObjectId } = require("../utils/convertId");

const testConvertValidHex = async () => {
  const result = ConvertIdtoObjectId({ user_id: testIdDocument1 });
  assert.ok(result.user_id instanceof ObjectId, "should convert valid hex to ObjectId");
  assert.strictEqual(result.user_id.toString(), testIdDocument1);
};

const testConvertInvalidString = async () => {
  const result = ConvertIdtoObjectId({ user_id: "not-a-valid-id" });
  assert.strictEqual(result.user_id, "not-a-valid-id", "should leave invalid string as-is");
};

const testConvertNull = async () => {
  const result = ConvertIdtoObjectId({ user_id: null });
  assert.strictEqual(result.user_id, null, "should leave null as-is");
};

const testConvertNested = async () => {
  const result = ConvertIdtoObjectId({
    data: { order_id: testIdDocument1 },
  });
  assert.ok(result.data.order_id instanceof ObjectId, "should convert nested _id fields");
};

const testConvertOperator = async () => {
  const result = ConvertIdtoObjectId({
    $set: { user_id: testIdDocument1 },
  });
  assert.ok(result.$set.user_id instanceof ObjectId, "should convert inside $ operators");
};

const testConvertArray = async () => {
  const result = ConvertIdtoObjectId({
    user_id: [testIdDocument1, testIdDocument2],
  });
  assert.ok(Array.isArray(result.user_id), "should return an array");
  assert.ok(result.user_id[0] instanceof ObjectId, "should convert array items to ObjectId");
  assert.ok(result.user_id[1] instanceof ObjectId, "should convert all array items");
};

const testConvertSkipsNonIdKeys = async () => {
  const result = ConvertIdtoObjectId({ name: "Alice", status: "active" });
  assert.strictEqual(result.name, "Alice", "should not modify non-id fields");
  assert.strictEqual(result.status, "active", "should preserve other fields");
};

const testConvertAlreadyObjectId = async () => {
  const oid = new ObjectId(testIdDocument1);
  const result = ConvertIdtoObjectId({ user_id: oid });
  assert.ok(result.user_id instanceof ObjectId, "should keep existing ObjectId");
};

// --------------- FindManyOptions tests ---------------

const testFindManyOptionsSort = async () => {
  const result = await MongoWraper.FindManyOptions(
    {
      _id: {
        $in: [
          new ObjectId(testIdDocument1),
          new ObjectId(testIdDocument2),
          new ObjectId(testIdDocument3),
        ],
      },
    },
    testCollection,
    testDB,
    { sort: { _id: -1 } },
  );

  assert.ok(Array.isArray(result), "should return an array");
  assert.strictEqual(result.length, 3, "should return 3 documents");
  assert.strictEqual(
    result[0]._id.toString(),
    testIdDocument3,
    "first result should be the last _id (desc sort)",
  );
};

const testFindManyOptionsLimit = async () => {
  const result = await MongoWraper.FindManyOptions(
    {
      _id: {
        $in: [
          new ObjectId(testIdDocument1),
          new ObjectId(testIdDocument2),
          new ObjectId(testIdDocument3),
        ],
      },
    },
    testCollection,
    testDB,
    { limit: 2 },
  );

  assert.ok(Array.isArray(result), "should return an array");
  assert.strictEqual(result.length, 2, "should return only 2 documents");
};

const testFindManyOptionsSkip = async () => {
  const all = await MongoWraper.FindManyOptions(
    {
      _id: {
        $in: [
          new ObjectId(testIdDocument1),
          new ObjectId(testIdDocument2),
          new ObjectId(testIdDocument3),
        ],
      },
    },
    testCollection,
    testDB,
    { sort: { _id: 1 } },
  );

  const skipped = await MongoWraper.FindManyOptions(
    {
      _id: {
        $in: [
          new ObjectId(testIdDocument1),
          new ObjectId(testIdDocument2),
          new ObjectId(testIdDocument3),
        ],
      },
    },
    testCollection,
    testDB,
    { sort: { _id: 1 }, skip: 1 },
  );

  assert.strictEqual(skipped.length, 2, "should return 2 documents after skipping 1");
  assert.strictEqual(
    skipped[0]._id.toString(),
    all[1]._id.toString(),
    "first skipped result should be the second document",
  );
};

const testFindManyOptionsProjection = async () => {
  const result = await MongoWraper.FindManyOptions(
    { _id: new ObjectId(testIdDocument1) },
    testCollection,
    testDB,
    { projection: { name: 1, _id: 0 } },
  );

  assert.strictEqual(result.length, 1, "should return 1 document");
  assert.ok(result[0].name, "should include projected field");
  assert.strictEqual(result[0]._id, undefined, "should exclude _id");
  assert.strictEqual(result[0].status, undefined, "should exclude non-projected fields");
};

// --------------- Distinct tests ---------------

const testDistinct = async () => {
  const result = await MongoWraper.Distinct("name", testCollection, testDB);

  assert.ok(Array.isArray(result), "should return an array");
  assert.strictEqual(result.length, 3, "should return 3 distinct names");
  assert.ok(result.includes("Test Document 1"), "should include 'Test Document 1'");
};

// --------------- FindLimitLast tests ---------------

const testFindLimitLast = async () => {
  const result = await MongoWraper.FindLimitLast(
    { status: "active" },
    2,
    testCollection,
    testDB,
  );

  assert.ok(Array.isArray(result), "should return an array");
  assert.strictEqual(result.length, 2, "should return 2 documents");
  assert.strictEqual(
    result[0]._id.toString(),
    testIdDocument3,
    "first result should be the newest document (desc sort)",
  );
};

const testFindLimitLastWithIdConversion = async () => {
  const result = await MongoWraper.FindLimitLast(
    { testCollection_id: testIdDocument1 },
    10,
    testCollection2,
    testDB,
  );

  assert.ok(Array.isArray(result), "should return an array");
  assert.strictEqual(result.length, 1, "should find 1 document matching the _id reference");
};

// --------------- FindOneLast tests ---------------

const testFindOneLast = async () => {
  const result = await MongoWraper.FindOneLast(
    { status: "active" },
    { _id: -1 },
    testCollection,
    testDB,
  );

  assert.ok(result, "should return a document");
  assert.strictEqual(
    result._id.toString(),
    testIdDocument3,
    "should return the newest document",
  );
};

// --------------- DeleteMongoCallback tests ---------------

const testDeleteMongoCallback = async () => {
  const tempId = "624e09075bda143a913c5d99";
  await MongoWraper.SavetoMongo(
    { _id: new ObjectId(tempId), name: "temp", status: "temp" },
    testCollection,
    testDB,
  );

  await MongoWraper.DeleteMongoCallback(tempId, testCollection, testDB);

  const result = await MongoWraper.FindIDOne(tempId, testCollection, testDB);
  assert.strictEqual(result, null, "document should be deleted");
};

// --------------- ConvertDatetoDatetime tests ---------------

const { ConvertDatetoDatetime } = require("../utils/convertDatetime");

const testDatetimeTopLevel = async () => {
  const result = ConvertDatetoDatetime({ created_datetime: "2024-01-15" });
  assert.ok(result.created_datetime instanceof Date, "should convert top-level _datetime to Date");
};

const testDatetimeNested = async () => {
  const result = ConvertDatetoDatetime({
    data: { updated_datetime: "2024-06-01" },
  });
  assert.ok(
    result.data.updated_datetime instanceof Date,
    "should convert nested _datetime to Date",
  );
};

const testDatetimeInsideOperator = async () => {
  const result = ConvertDatetoDatetime({
    $set: { created_datetime: "2024-01-15" },
  });
  assert.ok(
    result.$set.created_datetime instanceof Date,
    "should convert _datetime inside $ operators",
  );
};

const testDatetimePreservesObjectId = async () => {
  const oid = new ObjectId(testIdDocument1);
  const result = ConvertDatetoDatetime({ user_id: oid, name: "test" });
  assert.ok(result.user_id instanceof ObjectId, "should preserve ObjectId values");
  assert.strictEqual(result.name, "test", "should preserve other fields");
};

const testDatetimePreservesDate = async () => {
  const now = new Date();
  const result = ConvertDatetoDatetime({ createdAt: now });
  assert.ok(result.createdAt instanceof Date, "should preserve existing Date objects");
  assert.strictEqual(result.createdAt.getTime(), now.getTime(), "should keep same date value");
};

const testObjectIdStaticExport = async () => {
  const { ObjectId: StaticObjectId } = require("../index");
  assert.strictEqual(StaticObjectId, ObjectId, "static export should be the same ObjectId class");
  const id = new StaticObjectId(testIdDocument1);
  assert.ok(id instanceof ObjectId, "should create a valid ObjectId instance");
};

const testObjectIdInstanceExport = async () => {
  assert.strictEqual(MongoWraper.ObjectId, ObjectId, "instance export should be the same ObjectId class");
  const id = new MongoWraper.ObjectId(testIdDocument1);
  assert.ok(id instanceof ObjectId, "should create a valid ObjectId instance");
};

const testIndexCollection = "testIndexCollection";

const testInsertIndex = async () => {
  const result = await MongoWraper.InsertIndex({ name: 1 }, testIndexCollection, testDB);
  assert.strictEqual(typeof result, "string", "should return index name");
};

const testInsertIndexUnique = async () => {
  const result = await MongoWraper.InsertIndexUnique({ email: 1 }, testIndexCollection, testDB);
  assert.strictEqual(typeof result, "string", "should return index name");
};

const testGetIndexs = async () => {
  const indexes = await MongoWraper.getIndexs(testIndexCollection, testDB);
  assert.ok(Array.isArray(indexes), "should return an array");
  const indexNames = indexes.map((i) => i.name);
  assert.ok(indexNames.includes("name_1"), "should contain the non-unique index");
  assert.ok(indexNames.includes("email_1"), "should contain the unique index");
};

const testCleanupIndexCollection = async () => {
  const result = await MongoWraper.DropCollection(testIndexCollection, testDB);
  assert.strictEqual(result, true, "should drop the index test collection");
};

const testConvertPreservesDate = async () => {
  const now = new Date();
  const result = ConvertIdtoObjectId({ refundedAt: now, user_id: testIdDocument1 });
  assert.ok(result.refundedAt instanceof Date, "should preserve Date objects");
  assert.strictEqual(result.refundedAt.getTime(), now.getTime(), "should keep same date value");
  assert.ok(result.user_id instanceof ObjectId, "should still convert _id fields");
};

// --------------- Transaction tests ---------------

const txCollection = "testTxCollection";

const testTransactionCommit = async () => {
  try {
    await MongoWraper.Transaction(async (tx) => {
      await tx.SavetoMongo({ _id: new ObjectId("aaaaaaaaaaaaaaaaaaaaaaaa"), name: "tx-doc" }, txCollection, testDB);
      await tx.UpdateMongoBy_id("aaaaaaaaaaaaaaaaaaaaaaaa", { name: "tx-doc-updated" }, txCollection, testDB);
    });
    const doc = await MongoWraper.FindIDOne("aaaaaaaaaaaaaaaaaaaaaaaa", txCollection, testDB);
    assert.strictEqual(doc.name, "tx-doc-updated");
    await MongoWraper.DeleteMongoby_id("aaaaaaaaaaaaaaaaaaaaaaaa", txCollection, testDB);
  } catch (error) {
    if (error.message && error.message.includes("Transaction numbers")) {
      console.log("    ⚠ Skipped (standalone server — replica set required)");
      return;
    }
    throw error;
  }
};

const testTransactionRollback = async () => {
  try {
    await MongoWraper.SavetoMongo({ _id: new ObjectId("bbbbbbbbbbbbbbbbbbbbbbbb"), name: "before-tx" }, txCollection, testDB);
    try {
      await MongoWraper.Transaction(async (tx) => {
        await tx.UpdateMongoBy_id("bbbbbbbbbbbbbbbbbbbbbbbb", { name: "inside-tx" }, txCollection, testDB);
        throw new Error("intentional rollback");
      });
    } catch (e) {
      if (e.message !== "intentional rollback") throw e;
    }
    const doc = await MongoWraper.FindIDOne("bbbbbbbbbbbbbbbbbbbbbbbb", txCollection, testDB);
    assert.strictEqual(doc.name, "before-tx");
    await MongoWraper.DeleteMongoby_id("bbbbbbbbbbbbbbbbbbbbbbbb", txCollection, testDB);
  } catch (error) {
    if (error.message && error.message.includes("Transaction numbers")) {
      console.log("    ⚠ Skipped (standalone server — replica set required)");
      return;
    }
    throw error;
  }
};

// --------------- Pagination, listing and ND_ tests ---------------

const badQuery = { $invalidOperator: 1 };
const names = (docs) => docs.map((doc) => doc.name);

const testFindPaginated = async () => {
  const first = await MongoWraper.FindPaginated({}, 0, 2, testCollection, testDB);
  const second = await MongoWraper.FindPaginated({}, 1, 2, testCollection, testDB);
  assert.deepStrictEqual(names(first), ["Test Document 1", "Test Document 2"]);
  assert.deepStrictEqual(names(second), ["Test Document 3"]);
};

const testFindPaginatedOptions = async () => {
  const result = await MongoWraper.FindPaginatedOptions(
    {},
    1,
    1,
    testCollection,
    testDB,
    { sort: { name: -1 }, projection: { _id: 0, name: 1 }, hint: { _id: 1 }, allowDiskUse: true },
  );
  assert.deepStrictEqual(result, [{ name: "Test Document 2" }]);

  const byId = await MongoWraper.FindPaginatedOptions({ _id: testIdDocument3 }, 0, 5, testCollection, testDB);
  assert.deepStrictEqual(names(byId), ["Test Document 3"], "should convert a string _id");
};

const testFindPaginatedOptionsError = async () => {
  const result = await MongoWraper.FindPaginatedOptions(badQuery, 0, 2, testCollection, testDB);
  assert.deepStrictEqual(result, [], "should return an empty array on error");
};

const testFindPaginatedOptionsSessionError = async () => {
  const session = await MongoWraper.StartSession();
  try {
    await assert.rejects(
      MongoWraper.FindPaginatedOptions(badQuery, 0, 2, testCollection, testDB, { session }),
      { name: "MongoServerError" },
      "should rethrow the driver error when a session is provided",
    );
  } finally {
    await session.endSession();
  }
};

const testGetAll = async () => {
  const result = await MongoWraper.GetAll(testCollection, testDB);
  assert.deepStrictEqual(names(result), ["Test Document 1", "Test Document 2", "Test Document 3"]);
};

const testGetLastMongo = async () => {
  const result = await MongoWraper.GetLastMongo(2, testCollection, testDB);
  assert.deepStrictEqual(names(result), ["Test Document 3", "Test Document 2"]);
};

const testAggregationMongoCursor = async () => {
  const { cursor } = await MongoWraper.AggregationMongoCursor(
    [{ $sort: { _id: 1 } }],
    testCollection,
    testDB,
    1,
  );
  const first = await cursor.next();
  assert.strictEqual(first.name, "Test Document 1");
  assert.strictEqual(cursor.bufferedCount(), 0, "batchSize 1 should not buffer more documents");
  assert.deepStrictEqual(names(await cursor.toArray()), ["Test Document 2", "Test Document 3"]);
};

const testND_DeleteMongoby_id = async () => {
  await MongoWraper.InsertIndexUnique({ name: 1 }, testCollection, testDB);
  const result = await MongoWraper.ND_DeleteMongoby_id(testIdDocument1, testCollection, testDB);
  assert.strictEqual(result.matchedCount, 1);
  assert.strictEqual(result.modifiedCount, 1);

  const doc = await MongoWraper.FindIDOne(testIdDocument1, testCollection, testDB);
  assert.strictEqual(doc.status, "deleted");
  assert.match(doc.name, /^Deleted\d+-Test Document 1$/, "should free the unique value");
};

// The following ND_ tests run after document 1 has been soft-deleted
const testND_FindOne = async () => {
  const deleted = await MongoWraper.ND_FindOne({ _id: new ObjectId(testIdDocument1) }, testCollection, testDB);
  const active = await MongoWraper.ND_FindOne({ _id: new ObjectId(testIdDocument2) }, testCollection, testDB);
  assert.strictEqual(deleted, null, "should not return deleted documents");
  assert.strictEqual(active.name, "Test Document 2");
};

const testND_FindMany = async () => {
  const ascending = await MongoWraper.ND_FindMany({}, testCollection, testDB);
  const descending = await MongoWraper.ND_FindMany({}, testCollection, testDB, { _id: -1 });
  assert.deepStrictEqual(names(ascending), ["Test Document 2", "Test Document 3"]);
  assert.deepStrictEqual(names(descending), ["Test Document 3", "Test Document 2"]);
};

const testND_FindPaginated = async () => {
  const result = await MongoWraper.ND_FindPaginated({}, 1, 1, testCollection, testDB);
  assert.deepStrictEqual(names(result), ["Test Document 3"]);
};

// --------------- Population tests ---------------

const assertPopulated = (docs) => {
  assert.strictEqual(docs.length, 1, "should return 1 document");
  assert.strictEqual(docs[0].name, "Test Document 4");
  assert.deepStrictEqual(names(docs[0].testCollection), ["Test Document 1"]);
};

const testPopulate = async () => {
  const result = await MongoWraper.Populate(testCollection2, testDB, ["testCollection"]);
  assert.strictEqual(result.length, 3);
  const byName = Object.fromEntries(result.map((doc) => [doc.name, names(doc.testCollection)]));
  assert.deepStrictEqual(byName, {
    "Test Document 4": ["Test Document 1"],
    "Test Document 5": ["Test Document 2"],
    "Test Document 6": [],
  });
};

const testPopulateAuto = async () => {
  assertPopulated(await MongoWraper.PopulateAuto({ _id: testIdDocument4 }, testCollection2, testDB));
  const missing = await MongoWraper.PopulateAuto({ name: "missing" }, testCollection2, testDB);
  assert.deepStrictEqual(missing, []);
};

const testFindIDOnePopulated = async () => {
  assertPopulated(await MongoWraper.FindIDOnePopulated(testIdDocument4, testCollection2, testDB));
  const missing = await MongoWraper.FindIDOnePopulated(testIdDocument1, testCollection2, testDB);
  assert.deepStrictEqual(missing, {});
};

const testND_FindIDOnePopulated = async () => {
  assertPopulated(await MongoWraper.ND_FindIDOnePopulated(testIdDocument4, testCollection2, testDB));
  await MongoWraper.UpdateMongoBy_id(testIdDocument4, { status: "deleted" }, testCollection2, testDB);
  const deleted = await MongoWraper.ND_FindIDOnePopulated(testIdDocument4, testCollection2, testDB);
  assert.deepStrictEqual(deleted, {}, "should not return deleted documents");
};

// --------------- Atomic and raw update tests ---------------

const counterCollection = "testCounterCollection";

const testFindOneAndUpdate = async () => {
  const inserted = await MongoWraper.FindOneAndUpdate(
    { key: "raw" },
    { $set: { user_id: testIdDocument1, seen_datetime: "2026-01-01T00:00:00.000Z" }, $inc: { seq: 1 } },
    counterCollection,
    testDB,
    { upsert: true },
  );
  assert.strictEqual(inserted.ok, 1);
  assert.strictEqual(inserted.value, null, "upsert has no previous document");
  assert.strictEqual(inserted.lastErrorObject.updatedExisting, false);
  assert.ok(inserted.lastErrorObject.upserted instanceof ObjectId);

  const before = await MongoWraper.FindOneAndUpdate({ key: "raw" }, { $inc: { seq: 1 } }, counterCollection, testDB);
  assert.strictEqual(before.value.seq, 1, "should return the previous document by default");
  assert.ok(before.value.user_id instanceof ObjectId, "should convert _id fields");
  assert.ok(before.value.seen_datetime instanceof Date, "should convert _datetime fields");

  const after = await MongoWraper.FindOneAndUpdate(
    { key: "raw" },
    { $inc: { seq: 1 } },
    counterCollection,
    testDB,
    { returnDocument: "after" },
  );
  assert.strictEqual(after.value.seq, 3);
  assert.strictEqual(after.lastErrorObject.updatedExisting, true);
};

const testFindOneAndUpdateNoMatch = async () => {
  const result = await MongoWraper.FindOneAndUpdate({ key: "missing" }, { $inc: { seq: 1 } }, counterCollection, testDB);
  assert.strictEqual(result.value, null);
  assert.strictEqual(result.lastErrorObject.updatedExisting, false);
};

const testFindOneAndUpdateError = async () => {
  const result = await MongoWraper.FindOneAndUpdate({ key: "raw" }, { seq: 1 }, counterCollection, testDB);
  assert.strictEqual(result, null, "should return null when the update has no operators");
};

const testGetNextSequenceValue = async () => {
  const query = { key: "sequence" };
  // The first call creates the counter, so there is no previous value to return
  assert.strictEqual(await MongoWraper.GetNextSequenceValue(query, 1, counterCollection, testDB), null);
  assert.strictEqual(await MongoWraper.GetNextSequenceValue(query, 5, counterCollection, testDB), 1);
  assert.strictEqual(await MongoWraper.GetNextSequenceValue(query, 1, counterCollection, testDB), 6);
  const doc = await MongoWraper.FindOne(query, counterCollection, testDB);
  assert.strictEqual(doc.sequence_value, 7);
};

const testUpdateOneRaw = async () => {
  const result = await MongoWraper.UpdateOneRaw(
    { _id: testIdDocument1 },
    { $set: { user_id: testIdDocument2, seen_datetime: "2026-01-01T00:00:00.000Z" }, $inc: { seq: 2 } },
    counterCollection,
    testDB,
    { upsert: true },
  );
  assert.strictEqual(result.upsertedCount, 1);
  assert.strictEqual(result.upsertedId.toString(), testIdDocument1);

  const doc = await MongoWraper.FindIDOne(testIdDocument1, counterCollection, testDB);
  assert.strictEqual(doc.seq, 2);
  assert.ok(doc.user_id instanceof ObjectId);
  assert.ok(doc.seen_datetime instanceof Date);
};

// --------------- Array and field update tests ---------------

const arrayCollection = "testArrayCollection";
const arrayIds = [testIdDocument1, testIdDocument2];

const getTags = async () => {
  const docs = await MongoWraper.GetAll(arrayCollection, testDB);
  return docs.map((doc) => doc.tags);
};

const assertUpdated = (result, matched, modified) => {
  assert.strictEqual(result.matchedCount, matched, `should match ${matched}`);
  assert.strictEqual(result.modifiedCount, modified, `should modify ${modified}`);
};

const testSavetoMongoCallback = async () => {
  for (const id of arrayIds) {
    const result = await MongoWraper.SavetoMongoCallback(
      { _id: new ObjectId(id), tags: ["a"], oldName: "value" },
      arrayCollection,
      testDB,
    );
    assert.strictEqual(result, undefined, "should not return a result");
  }
  assert.deepStrictEqual(await getTags(), [["a"], ["a"]]);
};

const testUpdateMongoBy_idPush = async () => {
  assertUpdated(await MongoWraper.UpdateMongoBy_idPush(testIdDocument1, { tags: "b" }, arrayCollection, testDB), 1, 1);
  assert.deepStrictEqual(await getTags(), [["a", "b"], ["a"]]);
};

const testUpdateMongoManyBy_idPush = async () => {
  assertUpdated(await MongoWraper.UpdateMongoManyBy_idPush(arrayIds, { tags: "c" }, arrayCollection, testDB), 2, 2);
  assert.deepStrictEqual(await getTags(), [["a", "b", "c"], ["a", "c"]]);
};

const testUpdateMongoManyBy_idAddToSet = async () => {
  assertUpdated(await MongoWraper.UpdateMongoManyBy_idAddToSet(arrayIds, { tags: "b" }, arrayCollection, testDB), 2, 1);
  assert.deepStrictEqual(await getTags(), [["a", "b", "c"], ["a", "c", "b"]]);
};

const testUpdateMongoManyBy_idPull = async () => {
  assertUpdated(await MongoWraper.UpdateMongoManyBy_idPull(arrayIds, { tags: "c" }, arrayCollection, testDB), 2, 2);
  assert.deepStrictEqual(await getTags(), [["a", "b"], ["a", "b"]]);
};

const testUpdateMongoManyPull = async () => {
  const query = { _id: new ObjectId(testIdDocument1) };
  assertUpdated(await MongoWraper.UpdateMongoManyPull(query, { tags: "a" }, arrayCollection, testDB), 1, 1);
  assert.deepStrictEqual(await getTags(), [["b"], ["a", "b"]]);
};

const testUpdateMongoManyPullIDToCollectionPull = async () => {
  assertUpdated(await MongoWraper.UpdateMongoManyPullIDToCollectionPull({ tags: "a" }, arrayCollection, testDB), 1, 1);
  assert.deepStrictEqual(await getTags(), [["b"], ["b"]]);
};

const testUpdateBy_idPush_id = async () => {
  assertUpdated(
    await MongoWraper.UpdateBy_idPush_id(testIdDocument1, "related", testIdDocument3, arrayCollection, testDB),
    1,
    1,
  );
  const doc = await MongoWraper.FindIDOne(testIdDocument1, arrayCollection, testDB);
  assert.strictEqual(doc.related.length, 1);
  assert.ok(doc.related[0] instanceof ObjectId, "should push an ObjectId");
  assert.strictEqual(doc.related[0].toString(), testIdDocument3);
};

const testUpdateMongoManyRename = async () => {
  assertUpdated(await MongoWraper.UpdateMongoManyRename({}, { oldName: "newName" }, arrayCollection, testDB), 2, 2);
  const docs = await MongoWraper.GetAll(arrayCollection, testDB);
  assert.ok(docs.every((doc) => doc.newName === "value" && !("oldName" in doc)));
};

const testUpdateMongoBy_idRemoveProperty = async () => {
  assertUpdated(
    await MongoWraper.UpdateMongoBy_idRemoveProperty(testIdDocument1, "newName", arrayCollection, testDB),
    1,
    1,
  );
  const docs = await MongoWraper.GetAll(arrayCollection, testDB);
  assert.deepStrictEqual(docs.map((doc) => "newName" in doc), [false, true]);
};

// --------------- Session and connection tests ---------------

const testStartSession = async () => {
  const session = await MongoWraper.StartSession();
  assert.strictEqual(typeof session.withTransaction, "function");
  assert.strictEqual(session.hasEnded, false);
  await session.endSession();
  assert.strictEqual(session.hasEnded, true);
};

const testTransactionFindAndModify = async () => {
  try {
    const query = { key: "tx-sequence" };
    await MongoWraper.SavetoMongo({ ...query, sequence_value: 10 }, txCollection, testDB);
    const result = await MongoWraper.Transaction(async (tx) => {
      const previous = await tx.GetNextSequenceValue(query, 1, txCollection, testDB);
      const updated = await tx.FindOneAndUpdate(query, { $inc: { sequence_value: 1 } }, txCollection, testDB, {
        returnDocument: "after",
      });
      return { previous, updated: updated.value.sequence_value };
    });
    assert.deepStrictEqual(result, { previous: 10, updated: 12 });
  } catch (error) {
    if (error.message && error.message.includes("Transaction numbers")) {
      console.log("    ⚠ Skipped (standalone server — replica set required)");
      return;
    }
    throw error;
  }
};

const testDisconnect = async () => {
  await MongoWraper.disconnect();
  await MongoWraper.SavetoMongo({ name: "reconnected" }, arrayCollection, testDB);
  const doc = await MongoWraper.FindOne({ name: "reconnected" }, arrayCollection, testDB);
  assert.strictEqual(doc.name, "reconnected", "should reconnect automatically");
};

// --------------- Test runner ---------------

async function cleanupTestData() {
  await MongoWraper.DropCollection(testCollection, testDB);
  await MongoWraper.DropCollection(testCollection2, testDB);
  await MongoWraper.DropCollection(testIndexCollection, testDB);
  await MongoWraper.DropCollection(txCollection, testDB);
  await MongoWraper.DropCollection(counterCollection, testDB);
  await MongoWraper.DropCollection(arrayCollection, testDB);
}

const runTests = async () => {
  console.time("test");

  // Clean up residual data from previous failed runs
  await cleanupTestData();

  // Group 1: Single document CRUD
  console.log("\nGroup 1: Single document CRUD");
  await runTest("SavetoMongo", testSavetoMongo);
  await runTest("FindIDOne", testFindIDOne);
  await runTest("UpdateMongoBy_id", testUpdateMongoBy_id);
  await runTest("DeleteMongoby_id", testDeleteMongoby_id);

  // Group 2: Bulk operations + aggregation
  console.log("\nGroup 2: Bulk operations + aggregation");
  await runTest("SavetoMongoMany", testSavetoMongoMany);
  await runTest("AggregationMongo", testAggregationMongo);
  await runTest("DeleteMongo", () =>
    testDeleteMongo(
      [
        new ObjectId(testIdDocument1),
        new ObjectId(testIdDocument2),
        new ObjectId(testIdDocument3),
      ],
      testCollection,
      3,
    ),
  );

  // Group 3: Batch insert + bulk update
  console.log("\nGroup 3: Batch insert + bulk update");
  await runTest("SaveManyBatch", testSaveManyBatch);
  await runTest("UpdateMongoMany", () => testUpdateMongoMany(testCollection2));
  await runTest("DeleteMongo (collection2)", () =>
    testDeleteMongo(
      [
        new ObjectId(testIdDocument4),
        new ObjectId(testIdDocument5),
        new ObjectId(testIdDocument6),
      ],
      testCollection2,
      3,
    ),
  );

  // Group 4: Population
  console.log("\nGroup 4: Population");
  await runTest("SavetoMongoMany (re-insert)", testSavetoMongoMany);
  await runTest("SaveManyBatch (re-insert refs)", testSaveManyBatch);
  await runTest("ND_PopulateAuto", testND_PopulateAuto);
  await runTest("DeleteMongo (cleanup collection1)", () =>
    testDeleteMongo(
      [
        new ObjectId(testIdDocument1),
        new ObjectId(testIdDocument2),
        new ObjectId(testIdDocument3),
      ],
      testCollection,
      3,
    ),
  );
  await runTest("DeleteMongo (cleanup collection2)", () =>
    testDeleteMongo(
      [
        new ObjectId(testIdDocument4),
        new ObjectId(testIdDocument5),
        new ObjectId(testIdDocument6),
      ],
      testCollection2,
      3,
    ),
  );

  // Group 5: Core CRUD (FindOne, FindMany, FindManyLimit, UpdateMongo, UpsertMongo, Count)
  console.log("\nGroup 5: Core CRUD");
  await runTest("SavetoMongoMany (setup)", testSavetoMongoMany);
  await runTest("FindOne", testFindOne);
  await runTest("FindMany", testFindMany);
  await runTest("FindManyLimit", testFindManyLimit);
  await runTest("FindManyOptions sort", testFindManyOptionsSort);
  await runTest("FindManyOptions limit", testFindManyOptionsLimit);
  await runTest("FindManyOptions skip", testFindManyOptionsSkip);
  await runTest("FindManyOptions projection", testFindManyOptionsProjection);
  await runTest("Distinct", testDistinct);
  await runTest("FindLimitLast", testFindLimitLast);
  await runTest("FindOneLast", testFindOneLast);
  await runTest("UpdateMongo", testUpdateMongo);
  await runTest("UpsertMongo", testUpsertMongo);
  await runTest("Count", testCount);
  await runTest("DeleteMongoCallback", testDeleteMongoCallback);
  await runTest("DeleteMongo (cleanup)", () =>
    testDeleteMongo(
      [
        new ObjectId(testIdDocument1),
        new ObjectId(testIdDocument2),
        new ObjectId(testIdDocument3),
      ],
      testCollection,
      3,
    ),
  );

  // Group 5b: FindLimitLast with _id conversion (needs testCollection2 data)
  console.log("\nGroup 5b: FindLimitLast _id conversion");
  await runTest("SaveManyBatch (setup refs)", testSaveManyBatch);
  await runTest("FindLimitLast with _id conversion", testFindLimitLastWithIdConversion);
  await runTest("DeleteMongo (cleanup collection2)", () =>
    testDeleteMongo(
      [
        new ObjectId(testIdDocument4),
        new ObjectId(testIdDocument5),
        new ObjectId(testIdDocument6),
      ],
      testCollection2,
      3,
    ),
  );

  // Group 6: ConvertIdtoObjectId utility
  console.log("\nGroup 6: ConvertIdtoObjectId");
  await runTest("Convert valid hex24 to ObjectId", testConvertValidHex);
  await runTest("Leave invalid string as-is", testConvertInvalidString);
  await runTest("Leave null as-is", testConvertNull);
  await runTest("Convert nested _id fields", testConvertNested);
  await runTest("Convert inside $ operators", testConvertOperator);
  await runTest("Convert array of ids", testConvertArray);
  await runTest("Skip non-id keys", testConvertSkipsNonIdKeys);
  await runTest("Keep existing ObjectId", testConvertAlreadyObjectId);
  await runTest("Preserve Date objects", testConvertPreservesDate);

  // Group 7: ConvertDatetoDatetime utility
  console.log("\nGroup 7: ConvertDatetoDatetime");
  await runTest("Convert top-level _datetime to Date", testDatetimeTopLevel);
  await runTest("Convert nested _datetime to Date", testDatetimeNested);
  await runTest("Convert _datetime inside $ operators", testDatetimeInsideOperator);
  await runTest("Preserve ObjectId values", testDatetimePreservesObjectId);
  await runTest("Preserve existing Date objects", testDatetimePreservesDate);

  // Group 8: Indexes
  console.log("\nGroup 8: Indexes");
  await runTest("InsertIndex", testInsertIndex);
  await runTest("InsertIndexUnique", testInsertIndexUnique);
  await runTest("getIndexs", testGetIndexs);
  await runTest("DropCollection (cleanup indexes)", testCleanupIndexCollection);

  // Group 9: ObjectId export
  console.log("\nGroup 9: ObjectId export");
  await runTest("ObjectId static export", testObjectIdStaticExport);
  await runTest("ObjectId instance export", testObjectIdInstanceExport);

  // Group 10: Transactions (require replica set)
  console.log("\nGroup 10: Transactions");
  await runTest("Transaction commit", testTransactionCommit);
  await runTest("Transaction rollback", testTransactionRollback);
  await runTest("Transaction with findAndModify", testTransactionFindAndModify);

  // Group 11: Pagination, listing and soft delete
  console.log("\nGroup 11: Pagination, listing and soft delete");
  await MongoWraper.DropCollection(testCollection, testDB);
  await runTest("SavetoMongoMany (setup)", testSavetoMongoMany);
  await runTest("FindPaginated", testFindPaginated);
  await runTest("FindPaginatedOptions", testFindPaginatedOptions);
  await runTest("FindPaginatedOptions returns [] on error", testFindPaginatedOptionsError);
  await runTest("FindPaginatedOptions rethrows with session", testFindPaginatedOptionsSessionError);
  await runTest("GetAll", testGetAll);
  await runTest("GetLastMongo", testGetLastMongo);
  await runTest("AggregationMongoCursor", testAggregationMongoCursor);
  await runTest("ND_DeleteMongoby_id", testND_DeleteMongoby_id);
  await runTest("ND_FindOne", testND_FindOne);
  await runTest("ND_FindMany", testND_FindMany);
  await runTest("ND_FindPaginated", testND_FindPaginated);

  // Group 12: Population variants
  console.log("\nGroup 12: Population variants");
  await MongoWraper.DropCollection(testCollection, testDB);
  await runTest("SavetoMongoMany (setup)", testSavetoMongoMany);
  await runTest("SaveManyBatch (setup refs)", testSaveManyBatch);
  await runTest("Populate", testPopulate);
  await runTest("PopulateAuto", testPopulateAuto);
  await runTest("FindIDOnePopulated", testFindIDOnePopulated);
  await runTest("ND_FindIDOnePopulated", testND_FindIDOnePopulated);

  // Group 13: Atomic and raw updates
  console.log("\nGroup 13: Atomic and raw updates");
  await runTest("FindOneAndUpdate", testFindOneAndUpdate);
  await runTest("FindOneAndUpdate without match", testFindOneAndUpdateNoMatch);
  await runTest("FindOneAndUpdate returns null on error", testFindOneAndUpdateError);
  await runTest("GetNextSequenceValue", testGetNextSequenceValue);
  await runTest("UpdateOneRaw", testUpdateOneRaw);

  // Group 14: Array and field updates
  console.log("\nGroup 14: Array and field updates");
  await runTest("SavetoMongoCallback", testSavetoMongoCallback);
  await runTest("UpdateMongoBy_idPush", testUpdateMongoBy_idPush);
  await runTest("UpdateMongoManyBy_idPush", testUpdateMongoManyBy_idPush);
  await runTest("UpdateMongoManyBy_idAddToSet", testUpdateMongoManyBy_idAddToSet);
  await runTest("UpdateMongoManyBy_idPull", testUpdateMongoManyBy_idPull);
  await runTest("UpdateMongoManyPull", testUpdateMongoManyPull);
  await runTest("UpdateMongoManyPullIDToCollectionPull", testUpdateMongoManyPullIDToCollectionPull);
  await runTest("UpdateBy_idPush_id", testUpdateBy_idPush_id);
  await runTest("UpdateMongoManyRename", testUpdateMongoManyRename);
  await runTest("UpdateMongoBy_idRemoveProperty", testUpdateMongoBy_idRemoveProperty);

  // Group 15: Session and connection
  console.log("\nGroup 15: Session and connection");
  await runTest("StartSession", testStartSession);
  await runTest("disconnect and reconnect", testDisconnect);

  // Final cleanup
  await cleanupTestData();

  // Summary
  console.log(`\n${passed} passed, ${failed} failed\n`);
  console.timeEnd("test");
  process.exit(failed > 0 ? 1 : 0);
};

runTests();
