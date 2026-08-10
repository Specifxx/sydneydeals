import { CommentItem } from "@/components/comments/comment-item";
import { Markdown } from "@/components/markdown";
import type { CommentNode } from "@/lib/db/queries";
import { timeAgo } from "@/lib/utils";

function countReplies(node: CommentNode): number {
  return node.children.reduce((total, child) => total + 1 + countReplies(child), 0);
}

/**
 * Renders the thread on the server so react-markdown never reaches the client
 * bundle — the interactive shell around each comment is the only client code.
 */
export function CommentThread({
  nodes,
  dealId,
  viewerId,
  isStaff,
  depth = 0,
}: {
  nodes: CommentNode[];
  dealId: string;
  viewerId: string | null;
  isStaff: boolean;
  depth?: number;
}) {
  if (nodes.length === 0) return null;

  return (
    <div className={depth > 0 ? "border-l border-line pl-2 sm:pl-3" : undefined}>
      {nodes.map((node) => (
        <CommentItem
          key={node.id}
          id={node.id}
          dealId={dealId}
          author={node.author}
          score={node.score}
          viewerVote={node.viewerVote}
          createdLabel={timeAgo(node.createdAt)}
          createdAt={node.createdAt.toISOString()}
          isOp={node.isOp}
          isDeleted={node.isDeleted}
          isSignedIn={Boolean(viewerId)}
          canDelete={viewerId === node.author.id || isStaff}
          isOwn={viewerId === node.author.id}
          replyCount={countReplies(node)}
          body={
            node.isDeleted ? (
              <p>This comment was deleted.</p>
            ) : (
              <Markdown>{node.body}</Markdown>
            )
          }
          replies={
            node.children.length > 0 ? (
              <CommentThread
                nodes={node.children}
                dealId={dealId}
                viewerId={viewerId}
                isStaff={isStaff}
                depth={depth + 1}
              />
            ) : null
          }
        />
      ))}
    </div>
  );
}
