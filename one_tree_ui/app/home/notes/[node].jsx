export default async function Note({ params }) {
    const { nodeId } = params;
    return (
        <div>
            <h1>Note for {nodeId}</h1>
        </div>
    )
}