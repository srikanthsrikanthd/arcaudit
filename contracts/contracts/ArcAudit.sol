// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title ArcAudit — On-chain audit and review trail for addresses
contract ArcAudit {
    enum Severity { Info, Low, Medium, High, Critical }

    struct Audit {
        address auditor;
        address subject;
        string title;
        string finding;
        string recommendation;
        Severity severity;
        uint256 upvotes;
        uint256 downvotes;
        uint256 timestamp;
        mapping(address => int8) votes; // 1 = up, -1 = down
    }

    uint256 public totalAudits;
    mapping(uint256 => Audit) private audits;
    mapping(address => uint256[]) public auditsBySubject;
    mapping(address => uint256[]) public auditsByAuditor;

    event AuditSubmitted(uint256 indexed id, address auditor, address subject, Severity severity);
    event Voted(uint256 indexed id, address voter, bool upvote);

    function submit(
        address subject,
        string calldata title,
        string calldata finding,
        string calldata recommendation,
        uint8 severity
    ) external returns (uint256) {
        require(subject != address(0), "No subject");
        require(bytes(title).length > 0, "No title");
        require(bytes(finding).length > 0, "No finding");
        require(severity <= 4, "Severity 0-4");
        uint256 id = totalAudits++;
        audits[id].auditor = msg.sender;
        audits[id].subject = subject;
        audits[id].title = title;
        audits[id].finding = finding;
        audits[id].recommendation = recommendation;
        audits[id].severity = Severity(severity);
        audits[id].timestamp = block.timestamp;
        auditsBySubject[subject].push(id);
        auditsByAuditor[msg.sender].push(id);
        emit AuditSubmitted(id, msg.sender, subject, Severity(severity));
        return id;
    }

    function vote(uint256 id, bool upvote) external {
        Audit storage a = audits[id];
        require(a.auditor != msg.sender, "Cannot vote own audit");
        int8 prev = a.votes[msg.sender];
        if (prev == 1) { a.upvotes--; } else if (prev == -1) { a.downvotes--; }
        if (upvote) { a.upvotes++; a.votes[msg.sender] = 1; }
        else { a.downvotes++; a.votes[msg.sender] = -1; }
        emit Voted(id, msg.sender, upvote);
    }

    function getAudit(uint256 id) external view returns (
        address auditor, address subject, string memory title, string memory finding,
        string memory recommendation, uint8 severity,
        uint256 upvotes, uint256 downvotes, uint256 timestamp, int8 myVote
    ) {
        Audit storage a = audits[id];
        return (a.auditor, a.subject, a.title, a.finding, a.recommendation,
                uint8(a.severity), a.upvotes, a.downvotes, a.timestamp, a.votes[msg.sender]);
    }

    function getAuditsBySubject(address subject) external view returns (uint256[] memory) {
        return auditsBySubject[subject];
    }

    function getMyAuditIds() external view returns (uint256[] memory) {
        return auditsByAuditor[msg.sender];
    }

    function getReputationScore(address subject) external view returns (
        uint256 total_, uint256 upvotes_, uint256 downvotes_, uint256 criticals
    ) {
        uint256[] storage ids = auditsBySubject[subject];
        for (uint256 i = 0; i < ids.length; i++) {
            Audit storage a = audits[ids[i]];
            total_++;
            upvotes_ += a.upvotes;
            downvotes_ += a.downvotes;
            if (a.severity == Severity.Critical) criticals++;
        }
    }
}
