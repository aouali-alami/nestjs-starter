import { ArgumentsHost, BadRequestException, Logger, NotFoundException } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { Prisma } from '@prisma/client';
import { AllExceptionsFilter, ErrorResponse } from './all-exceptions.filter';

describe('AllExceptionsFilter', () => {
  const reply = jest.fn();
  const adapterHost = {
    httpAdapter: { reply, getRequestUrl: () => '/test' },
  } as unknown as HttpAdapterHost;
  const host = {
    switchToHttp: () => ({ getRequest: () => ({ id: 'req-1' }), getResponse: () => ({}) }),
  } as unknown as ArgumentsHost;

  const filter = new AllExceptionsFilter(adapterHost);

  function lastBody(): ErrorResponse {
    return reply.mock.calls.at(-1)?.[1] as ErrorResponse;
  }

  beforeEach(() => {
    reply.mockClear();
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  it('renders HTTP exceptions with their status and message', () => {
    filter.catch(new NotFoundException('User not found'), host);

    expect(reply).toHaveBeenCalledWith({}, expect.any(Object), 404);
    expect(lastBody()).toMatchObject({
      statusCode: 404,
      error: 'Not Found',
      message: 'User not found',
      path: '/test',
      requestId: 'req-1',
    });
  });

  it('keeps validation messages as a list', () => {
    filter.catch(new BadRequestException(['email must be an email']), host);

    expect(lastBody().message).toEqual(['email must be an email']);
  });

  it('maps Prisma unique-constraint violations to 409', () => {
    const error = new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
      code: 'P2002',
      clientVersion: 'test',
    });

    filter.catch(error, host);

    expect(lastBody()).toMatchObject({ statusCode: 409, error: 'Conflict' });
  });

  it('hides details of unexpected errors', () => {
    filter.catch(new Error('database password is hunter2'), host);

    expect(lastBody()).toMatchObject({ statusCode: 500, message: 'Internal server error' });
  });
});
