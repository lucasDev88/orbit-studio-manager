import { Revision, IRevision, RevisionStatus } from "../models/Revision";

export class RevisionRepository {
  public async create(data: Partial<IRevision>): Promise<IRevision> {
    return await Revision.create(data);
  }

  public async findByOrder(orderId: string): Promise<IRevision[]> {
    return await Revision.find({ orderId }).sort({ number: 1 });
  }

  public async countByOrder(orderId: string): Promise<number> {
    return await Revision.countDocuments({ orderId });
  }

  public async updateStatus(
    id: string,
    status: RevisionStatus,
    resolvedBy?: string,
  ): Promise<IRevision | null> {
    return await Revision.findByIdAndUpdate(
      id,
      {
        status,
        ...(resolvedBy ? { resolvedBy, resolvedAt: new Date() } : {}),
      },
      { returnDocument: "after" },
    );
  }

  public async findPending(orderId: string): Promise<IRevision | null> {
    return await Revision.findOne({ orderId, status: RevisionStatus.PENDING });
  }
}