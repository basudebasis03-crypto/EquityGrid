import { Queue, Worker } from 'bullmq';
import { getRedisConnection } from '../cache/cacheManager.js';
import { logger } from '../utils/logger.js';

const queues = new Map();
const handlers = new Map();
const workers = [];

export function registerJobHandler(queueName, handler) {
  handlers.set(queueName, handler);
  const conn = getRedisConnection();
  if (conn) {
    const queue = new Queue(queueName, { connection: conn });
    queues.set(queueName, queue);
    const worker = new Worker(
      queueName,
      async (job) => handler(job.data),
      { connection: conn }
    );
    worker.on('failed', (job, err) => {
      logger.error('BullMQ job failed', { queueName, jobId: job?.id, error: err.message });
    });
    workers.push(worker);
  }
}

export async function enqueueJob(queueName, jobName, payload) {
  const queue = queues.get(queueName);
  if (queue) {
    const job = await queue.add(jobName, payload, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 1000 },
      removeOnComplete: 50,
      removeOnFail: 100,
    });
    return { mode: 'bullmq', jobId: job.id };
  }

  const handler = handlers.get(queueName);
  if (handler) {
    const syntheticId = `local-${Date.now()}`;
    queueMicrotask(() => {
      Promise.resolve(handler(payload)).catch((err) => {
        logger.error('Async background task failed', { queueName, error: err.message });
      });
    });
    return { mode: 'in-process', jobId: syntheticId };
  }

  return { mode: 'noop', jobId: null };
}

export function getQueueStatus() {
  return {
    bullmqActive: queues.size > 0,
    registeredQueues: Array.from(handlers.keys()),
  };
}
