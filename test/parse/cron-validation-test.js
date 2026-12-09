const later = require('../..');
const should = require('should');

describe('Cron Validation', function () {
  later.date.UTC();

  function invalid(expression, field, name, hasSeconds) {
    let error;
    try {
      later.parse.cron(expression, hasSeconds);
    } catch (error_) {
      error = error_;
    }

    should.exist(error);
    error.code.should.eql('ERR_INVALID_CRON');
    error.fieldNumber.should.eql(field);
    error.fieldName.should.eql(name);
    error.message.should.containEql(`field ${field}`);
    error.message.should.containEql(name);
  }

  describe('field values', function () {
    it('should reject an out-of-range minute', function () {
      invalid('60 * * * *', 1, 'minute');
    });

    it('should reject an out-of-range hour', function () {
      invalid('0 24 * * *', 2, 'hour');
    });

    it('should reject an out-of-range day of month', function () {
      invalid('0 0 32 * *', 3, 'day of month');
    });

    it('should reject an out-of-range month', function () {
      invalid('0 0 * 13 *', 4, 'month');
    });

    it('should reject an out-of-range day of week', function () {
      invalid('0 0 * * 8', 5, 'day of week');
    });

    it('should reject an out-of-range second', function () {
      invalid('60 0 0 1 1 *', 1, 'second', true);
    });

    it('should reject an out-of-range year', function () {
      invalid('0 0 * * * 2100', 6, 'year');
    });
  });

  describe('syntax', function () {
    it('should reject non-numeric values', function () {
      invalid('nope * * * *', 1, 'minute');
    });

    it('should reject reversed ranges', function () {
      invalid('5-1 * * * *', 1, 'minute');
    });

    it('should reject zero and negative steps', function () {
      invalid('*/0 * * * *', 1, 'minute');
    });

    it('should reject incomplete ranges', function () {
      invalid('1- * * * *', 1, 'minute');
    });

    it('should reject empty list entries', function () {
      invalid('1,,2 * * * *', 1, 'minute');
    });

    it('should reject invalid field counts', function () {
      should.throws(
        () => later.parse.cron('* * * *'),
        /field count is invalid/
      );
    });
  });

  describe('impossible combinations', function () {
    it('should reject February 31', function () {
      should.throws(
        () => later.parse.cron('0 0 31 2 *'),
        /can never occur together/
      );
    });

    it('should reject February 30', function () {
      should.throws(
        () => later.parse.cron('0 0 30 2 *'),
        /can never occur together/
      );
    });

    it('should reject April 31', function () {
      should.throws(
        () => later.parse.cron('0 0 31 4 *'),
        /can never occur together/
      );
    });

    it('should reject February 29 when no selected year is a leap year', function () {
      should.throws(
        () => later.parse.cron('0 0 29 2 * 2099'),
        /can never occur together/
      );
    });

    it('should accept February 29', function () {
      should.doesNotThrow(() => later.parse.cron('0 0 29 2 *'));
    });

    it('should accept February 29 in a leap year', function () {
      should.doesNotThrow(() => later.parse.cron('0 0 29 2 * 2024'));
    });

    it('should accept day 31 when some selected months have 31 days', function () {
      should.doesNotThrow(() => later.parse.cron('0 0 31 * *'));
      should.doesNotThrow(() => later.parse.cron('0 0 31 1,2 *'));
    });

    it('should accept the last day of every month', function () {
      should.doesNotThrow(() => later.parse.cron('0 0 L * *'));
    });
  });

  describe('valid schedules', function () {
    it('should keep firing exactly at midnight', function () {
      const schedule = later.schedule(later.parse.cron('0 0 * * *'));
      const next = schedule.next(2, new Date('2024-01-01T00:00:00.000Z'));
      next.should.eql([
        new Date('2024-01-01T00:00:00.000Z'),
        new Date('2024-01-02T00:00:00.000Z')
      ]);
    });

    it('should fire on leap days', function () {
      const schedule = later.schedule(later.parse.cron('0 0 29 2 *'));
      const next = schedule.next(2, new Date('2024-01-01T00:00:00.000Z'));
      next.should.eql([
        new Date('2024-02-29T00:00:00.000Z'),
        new Date('2028-02-29T00:00:00.000Z')
      ]);
    });

    it('should keep parsing legacy aliases', function () {
      later.parse
        .cron('@monthly')
        .schedules[0].should.eql(later.parse.cron('0 0 1 * *').schedules[0]);
      later.parse
        .cron('@weekly')
        .schedules[0].should.eql(later.parse.cron('0 0 * * 0').schedules[0]);
    });
  });
});
